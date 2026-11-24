'use client';

import { useMediaQuery } from '@dimensiondev/hooks/useMediaQuery';

import { usePathname } from '#/esm/navigation.js';
import { DOCK_LG_BREAKPOINT, type DockWalletAffordance } from '#/helpers/resolveDockLayout.js';
import { isWalletDisabledPath, isWalletFabOnlyPath, isWalletOnDemandPath } from '#/helpers/walletDockPaths.js';
import { useIsCreatedPrivyWallet } from '#/hooks/useIsCreatedPrivyWallet.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const LG_MEDIA_QUERY = `(min-width: ${DOCK_LG_BREAKPOINT}px)`;

/**
 * Whether the Firefly Wallet drawer (`components/FireflyWallet.tsx`) is on this page, whether it is
 * open, and what it shows in the bottom-right corner while closed: the floating button on FAB-only
 * pages and below `lg`, the peek bar otherwise. Read-only: the dock places companion windows
 * around it.
 */
export function useWalletDockPresence(): {
    isPresent: boolean;
    isOpen: boolean;
    closedAffordance: DockWalletAffordance;
} {
    const isLogin = useIsLoginFirefly();
    const { isCreatedPrivyWallet } = useIsCreatedPrivyWallet();
    const pathname = usePathname();
    const isOpen = useGlobalState.use.fireflyWalletIsOpen();
    const isLg = useMediaQuery(LG_MEDIA_QUERY, true);

    const isPresent =
        isLogin &&
        isCreatedPrivyWallet &&
        !isWalletDisabledPath(pathname) &&
        (!isWalletOnDemandPath(pathname) || isOpen);

    // A closed wallet on an on-demand page is not shown at all, so `isPresent` already covers it.
    const closedAffordance: DockWalletAffordance = !isPresent
        ? 'none'
        : isLg && !isWalletFabOnlyPath(pathname)
          ? 'peek'
          : 'button';

    return { isPresent, isOpen: isPresent && isOpen, closedAffordance };
}
