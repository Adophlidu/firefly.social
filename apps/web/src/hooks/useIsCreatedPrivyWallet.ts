'use client';

import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';
import { useQuery } from '@tanstack/react-query';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getPrivyWalletConnectionsQuery, usePrivyConnections } from '#/hooks/usePrivyConnections.js';
import { createPrivyWallet } from '#/providers/firefly/endpoint/createPrivyWallet.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useIsCreatedPrivyWallet() {
    const isLogin = useIsLoginFirefly();
    const { currentProfileSession } = useFireflyProfileStore();
    const { connections, isLoading: isLoadingPrivyConnections } = usePrivyConnections();
    const isCreatedPrivyWallet = connections.length >= 2;
    const enabled = !isLoadingPrivyConnections && isLogin && !isCreatedPrivyWallet;

    const { isLoading, error } = useQuery({
        queryKey: ['create-privy-wallet', currentProfileSession?.profileId, enabled],
        async queryFn() {
            const data = await createPrivyWallet();
            if (!data?.accountId) {
                captureException(ExceptionId.CUSTOM_ERROR, new Error('Create privy wallet failed'), {
                    type: 'create_privy_wallet',
                    profileId: currentProfileSession?.profileId as string,
                });
                return;
            }
            await retry(async () => {
                const { connected } = await queryClient.fetchQuery({
                    ...getPrivyWalletConnectionsQuery(),
                    staleTime: 0,
                });
                if (connected.length < 2) throw new InvalidResultError();
            });
            return data;
        },
        enabled,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
        refetchOnMount: false,
        staleTime: STALE_TIMES.INFINITY,
    });

    return {
        isLoading,
        /** The wallet is not known to exist yet, but the lookup (or its creation) is still running. */
        isResolving: !isCreatedPrivyWallet && (isLoadingPrivyConnections || isLoading),
        isCreatedPrivyWallet,
        error,
    };
}
