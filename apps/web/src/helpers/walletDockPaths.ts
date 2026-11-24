import { PageRoute } from '@dimensiondev/enums';

import { GTA6_EVENT_PATHNAME } from '#/constants/gta6Event.js';

/** Pages where the Firefly Wallet drawer is not rendered at all and an open one closes. */
export function isWalletDisabledPath(pathname: string) {
    return (
        pathname.startsWith(PageRoute.Settings) ||
        pathname.startsWith(PageRoute.Messages) ||
        // The GTA 6 campaign page only links out to markets, so it has no use for the wallet.
        pathname === GTA6_EVENT_PATHNAME
    );
}

/** Pages that collapse the closed drawer to a FAB instead of peeking a 56px header bar. */
export function isWalletFabOnlyPath(pathname: string) {
    return pathname.startsWith(PageRoute.Perpetuals) || pathname.startsWith('/event/');
}

/**
 * Pages that hide the closed wallet like a disabled path, but may open it on demand: a perps card
 * on chat opens the order form, CS2 My Rewards opens the reward history (FW-8430, FW-8437).
 */
export function isWalletOnDemandPath(pathname: string) {
    return pathname.startsWith(PageRoute.Chat) || pathname === '/event/cs2';
}
