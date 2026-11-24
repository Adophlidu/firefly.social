'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';
import { useIsFetching, useQuery } from '@tanstack/react-query';

import { usePathname } from '#/esm/navigation.js';
import { DOCK_LG_BREAKPOINT, type DockWalletAffordance } from '#/helpers/resolveDockLayout.js';
import { isWalletDisabledPath, isWalletFabOnlyPath, isWalletOnDemandPath } from '#/helpers/walletDockPaths.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getPrivyWalletConnectionsQuery } from '#/hooks/usePrivyConnections.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useWalletStackStore } from '#/store/useWalletStackStore.js';

const LG_MEDIA_QUERY = `(min-width: ${DOCK_LG_BREAKPOINT}px)`;

/** Key prefix of `useIsCreatedPrivyWallet`'s creation query; only watched here, never started. */
const CREATE_PRIVY_WALLET_QUERY_KEY = ['create-privy-wallet'];

/**
 * Whether the Firefly Wallet drawer (`components/FireflyWallet.tsx`) is on this page, whether it is
 * open, and what it shows in the bottom-right corner while closed: the floating button on FAB-only
 * pages and below `lg`, the peek bar otherwise.
 *
 * Read-only with respect to the wallet: it never creates one. "Has a wallet" comes from the Privy
 * connections the wallet itself reads (fetched only where the wallet can mount: `isWalletMountable`
 * from `canMountFireflyWallet`, a signed-in account and an active wallet stack). An open request
 * that the wallet answers with its "opening" placeholder (`FireflyWalletOpening`: the stack still
 * booting, or the wallet lookup or creation still running) counts as an open wallet in column 0.
 */
export function useWalletDockPresence(isWalletMountable: boolean): {
    isPresent: boolean;
    isOpen: boolean;
    closedAffordance: DockWalletAffordance;
} {
    const isLogin = useIsLoginFirefly();
    const isStackActive = useWalletStackStore((state) => state.active);
    const pathname = usePathname();
    const isOpenRequested = useGlobalState.use.fireflyWalletIsOpen();
    const isLg = useMediaQuery(LG_MEDIA_QUERY, true);

    const canReadWallet = isWalletMountable && isLogin && isStackActive;
    const { data: connections = EMPTY_LIST, isLoading: isLoadingConnections } = useQuery({
        ...getPrivyWalletConnectionsQuery(),
        enabled: canReadWallet,
    });
    const isCreatingWallet = useIsFetching({ queryKey: CREATE_PRIVY_WALLET_QUERY_KEY }) > 0;
    // Same threshold as useIsCreatedPrivyWallet.
    const hasWallet = canReadWallet && connections.length >= 2;

    // The real drawer: a closed one on an on-demand page is not shown at all.
    const isDrawer =
        hasWallet && !isWalletDisabledPath(pathname) && (!isWalletOnDemandPath(pathname) || isOpenRequested);
    // The open drawer's placeholder, as AppWalletService and FireflyWallet render it.
    const isOpening =
        !hasWallet &&
        isWalletMountable &&
        isLogin &&
        isOpenRequested &&
        (!isStackActive || isLoadingConnections || isCreatingWallet);

    const closedAffordance: DockWalletAffordance = !isDrawer
        ? 'none'
        : isLg && !isWalletFabOnlyPath(pathname)
          ? 'peek'
          : 'button';

    return {
        isPresent: isDrawer || isOpening,
        isOpen: isOpening || (isDrawer && isOpenRequested),
        closedAffordance,
    };
}
