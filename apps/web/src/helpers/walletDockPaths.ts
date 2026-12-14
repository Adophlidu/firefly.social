import { PageRoute } from '@dimensiondev/enums';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

import { isCampaignDockEntryHidden } from '#/helpers/isCampaignDockEntryHidden.js';

const POLYMARKET_EVENT_ROUTE = '/polymarket/event';

/** Pages where the Firefly Wallet drawer is not rendered at all and an open one closes. */
export function isWalletDisabledPath(pathname: string) {
    return pathname.startsWith(PageRoute.Settings) || pathname.startsWith(PageRoute.Messages);
}

/**
 * Pages that hide the closed wallet entry in the Floating Dock, while still letting triggers
 * open the wallet on demand (e.g., perps cards on chat, campaign rewards). Campaign pages are
 * on-demand unless `CAMPAIGN_DOCK_ENTRIES` turns the wallet slot on.
 */
export function isWalletOnDemandPath(pathname: string) {
    return pathname.startsWith(PageRoute.Chat) || isCampaignDockEntryHidden(pathname, 'wallet');
}

/** Prediction market detail routes where Firefly Wallet defaults to attached on wide desktop. */
export function isPredictionEventDetailPath(pathname: string) {
    return isRoutePathname(stripLocalePathname(pathname), POLYMARKET_EVENT_ROUTE);
}

/**
 * Wide desktop routes (`>= 1280px`) where Firefly Wallet defaults to attached on the far-right
 * edge (Perps trading terminal and Prediction market detail pages). Users can still detach or
 * re-attach the wallet pane from its title bar at any time.
 */
export function isWalletAttachDefaultPath(pathname: string) {
    const normalized = stripLocalePathname(pathname);
    return isRoutePathname(normalized, PageRoute.Perpetuals) || isPredictionEventDetailPath(normalized);
}
