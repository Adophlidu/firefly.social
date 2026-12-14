'use client';

import { useIsFetching, useQuery } from '@tanstack/react-query';

import { usePathname } from '#/esm/navigation.js';
import { queryMyPrivyWallets } from '#/helpers/queryMyPrivyWallets.js';
import { hasPrivyWallets } from '#/helpers/resolvePrivyWallets.js';
import { isWalletDisabledPath, isWalletOnDemandPath } from '#/helpers/walletDockPaths.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useWalletStackStore } from '#/store/useWalletStackStore.js';

/** Key prefix of `useIsCreatedPrivyWallet`'s creation query; only watched here, never started. */
const CREATE_PRIVY_WALLET_QUERY_KEY = ['create-privy-wallet'];

/**
 * Read-only view of whether the Firefly Wallet is available on this page, whether its panel is
 * currently open, and whether its persistent icon slot should appear in the Floating Dock capsule.
 */
export function useWalletDockPresence(isWalletMountable: boolean): {
    isPresent: boolean;
    isOpen: boolean;
    isSlotVisible: boolean;
} {
    const isLogin = useIsLoginFirefly();
    const isStackActive = useWalletStackStore((state) => state.active);
    const pathname = usePathname();
    const isOpenRequested = useGlobalState.use.fireflyWalletIsOpen();

    const canReadWallet = isWalletMountable && isLogin && isStackActive;
    const { data: wallets, isLoading: isLoadingWallets } = useQuery({
        ...queryMyPrivyWallets,
        enabled: canReadWallet,
    });
    const isCreatingWallet = useIsFetching({ queryKey: CREATE_PRIVY_WALLET_QUERY_KEY }) > 0;
    const hasWallet = canReadWallet && hasPrivyWallets(wallets);

    const isDisabled = isWalletDisabledPath(pathname);
    const isOnDemand = isWalletOnDemandPath(pathname);

    const isSlotVisible = hasWallet && !isDisabled && !isOnDemand;
    const isDrawer = hasWallet && !isDisabled && (!isOnDemand || isOpenRequested);
    const isOpening =
        !hasWallet &&
        isWalletMountable &&
        isLogin &&
        isOpenRequested &&
        (!isStackActive || isLoadingWallets || isCreatingWallet);

    return {
        isPresent: isDrawer || isOpening,
        isOpen: isOpening || (isDrawer && isOpenRequested),
        isSlotVisible,
    };
}
