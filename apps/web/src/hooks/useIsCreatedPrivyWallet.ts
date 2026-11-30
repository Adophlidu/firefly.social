'use client';

import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { createMyPrivyWallets } from '#/helpers/queryMyPrivyWallets.js';
import { hasPrivyWallets } from '#/helpers/resolvePrivyWallets.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { usePrivyWallets } from '#/hooks/usePrivyWallets.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export function useIsCreatedPrivyWallet() {
    const isLogin = useIsLoginFirefly();
    const { currentProfileSession } = useFireflyProfileStore();
    const { wallets, isLoading: isLoadingPrivyWallets, isError: isPrivyWalletLookupFailed } = usePrivyWallets();
    const isCreatedPrivyWallet = hasPrivyWallets(wallets);
    // Only a lookup that says "no wallet" leads to creating one, never a failed lookup.
    const enabled = !isLoadingPrivyWallets && !isPrivyWalletLookupFailed && isLogin && !isCreatedPrivyWallet;

    const { isLoading, error } = useQuery({
        queryKey: ['create-privy-wallet', currentProfileSession?.profileId, enabled],
        async queryFn() {
            // Stores the created wallets as the wallet lookup's data, which flips isCreatedPrivyWallet.
            const created = await createMyPrivyWallets(wallets);
            if (!hasPrivyWallets(created)) {
                captureException(ExceptionId.CUSTOM_ERROR, new Error('Create privy wallet failed'), {
                    type: 'create_privy_wallet',
                    profileId: currentProfileSession?.profileId as string,
                });
                return null;
            }
            return created;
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
        isResolving: !isCreatedPrivyWallet && (isLoadingPrivyWallets || isLoading),
        isCreatedPrivyWallet,
        error,
    };
}
