import { PageRoute } from '@dimensiondev/enums';

import { isCampaignDockEntryHidden } from '#/helpers/isCampaignDockEntryHidden.js';
import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';

/** Pages where the Firefly Wallet drawer is not rendered at all and an open one closes. */
export function isWalletDisabledPath(pathname: string) {
    return pathname.startsWith(PageRoute.Settings) || pathname.startsWith(PageRoute.Messages);
}

/** Pages that collapse the closed drawer to a FAB instead of peeking a 56px header bar. */
export function isWalletFabOnlyPath(pathname: string) {
    return pathname.startsWith(PageRoute.Perpetuals) || isEventIframeShellPath(pathname);
}

/**
 * Pages that hide the closed wallet like a disabled path, but may open it on demand: a perps card
 * on chat opens the order form, CS2 My Rewards opens the reward history (FW-8430, FW-8437).
 * Campaign pages are on demand unless `CAMPAIGN_DOCK_ENTRIES` turns the wallet entry on.
 */
export function isWalletOnDemandPath(pathname: string) {
    return pathname.startsWith(PageRoute.Chat) || isCampaignDockEntryHidden(pathname, 'wallet');
}
