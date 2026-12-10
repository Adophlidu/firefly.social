'use client';

import {
    decodePerpsFavoriteChanged,
    IframeBridgeMethod,
    iframeBridgeProvider,
    type PerpsFavoriteChanged,
} from '@dimensiondev/iframe-bridge';
import { t } from '@lingui/core/macro';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo } from 'react';

import { toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { openLoginModal } from '#/controllers/openLoginModal.js';
import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import {
    createPerpsFavorite,
    getPerpsFavorites,
    type PerpsFavorite,
    removePerpsFavorite,
} from '#/providers/firefly/perps/perpsFavorites.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function usePerpsFavorites() {
    const queryClient = useQueryClient();
    const subscribeToWalletEvents = useGlobalState.use.subscribeToWalletEvents();
    const currentProfileSession = useFireflyProfileStore.use.currentProfileSession();
    const profileId = currentProfileSession?.profileId;

    const favoritesQueryKey = useMemo(() => ['perps', 'favorites', profileId] as const, [profileId]);
    const favoritesQuery = useQuery({
        queryKey: favoritesQueryKey,
        queryFn: () => getPerpsFavorites(200),
        enabled: Boolean(profileId),
        staleTime: 5 * 60 * 1000,
    });

    useEffect(
        () =>
            subscribeToWalletEvents('PERPS_FAVORITE_CHANGED', (data) => {
                const decoded = decodePerpsFavoriteChanged(data);
                if (!decoded.ok) return;
                const { favorite, name } = decoded.value;
                queryClient.setQueryData<PerpsFavorite[]>(favoritesQueryKey, (current = []) =>
                    favorite
                        ? current.some((item) => item.name.toLowerCase() === name.toLowerCase())
                            ? current
                            : [...current, { name }]
                        : current.filter((item) => item.name.toLowerCase() !== name.toLowerCase()),
                );
                void queryClient.invalidateQueries({ queryKey: favoritesQueryKey });
            }),
        [favoritesQueryKey, queryClient, subscribeToWalletEvents],
    );

    const favorites = useMemo(
        () => new Map((favoritesQuery.data ?? []).map(({ name }, index) => [name.toLowerCase(), index + 1])),
        [favoritesQuery.data],
    );

    const favoriteMutation = useMutation({
        mutationFn: async ({ name, favorite }: { name: string; favorite: boolean }) => {
            if (favorite) return removePerpsFavorite(name);
            return createPerpsFavorite(name);
        },
        onMutate: async ({ name, favorite }) => {
            await queryClient.cancelQueries({ queryKey: favoritesQueryKey });
            const previous = queryClient.getQueryData<PerpsFavorite[]>(favoritesQueryKey);
            queryClient.setQueryData<PerpsFavorite[]>(favoritesQueryKey, (current = []) =>
                favorite
                    ? current.filter((item) => item.name.toLowerCase() !== name.toLowerCase())
                    : [...current, { name }],
            );
            return { previous };
        },
        onError: (error, { favorite }, context) => {
            queryClient.setQueryData(favoritesQueryKey, context?.previous);
            enqueueMessageFromError(
                error,
                favorite ? t`Failed to remove market from favorites` : t`Failed to add market to favorites`,
            );
        },
        onSuccess: (_data, { favorite, name }) => {
            const data = {
                type: 'PERPS_FAVORITE_CHANGED',
                name,
                favorite: !favorite,
            } satisfies PerpsFavoriteChanged;
            void iframeBridgeProvider.request(
                IframeBridgeMethod.FIREFLY_WALLET_NOTIFY,
                { type: data.type, data },
                { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
            );
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: favoritesQueryKey }),
    });

    const { mutate: mutateFavorite } = favoriteMutation;
    const toggleFavorite = useCallback(
        (coin: string) => {
            if (!profileId) {
                openLoginModal();
                return;
            }
            const name = toRawPerpsMarketName(coin);
            mutateFavorite({ name, favorite: favorites.has(name.toLowerCase()) });
        },
        [favorites, mutateFavorite, profileId],
    );

    const isFavorite = useCallback(
        (coin: string) => favorites.has(toRawPerpsMarketName(coin).toLowerCase()),
        [favorites],
    );

    return {
        favorites,
        isFavorite,
        isLoggedIn: Boolean(profileId),
        isLoading: favoritesQuery.isPending && Boolean(profileId),
        isPending: favoriteMutation.isPending,
        toggleFavorite,
    };
}
