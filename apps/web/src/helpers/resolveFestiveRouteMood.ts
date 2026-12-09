import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';

import { isEventIframeShellPath } from '#/helpers/isEventIframeShellPath.js';

/**
 * How much of the Christmas skin's atmosphere a route gets:
 * - `full`: snow in three layers (one in front of the content), gold lights, aurora.
 * - `calm`: trading, charts, order forms and prediction prices. Nothing in front of the content,
 *   no gold lights (they could read as a price signal), thinner snow, no sky glow, no blizzard.
 * - `chat`: the AI chat keeps only the calm snow, with no sky and no lights. Its own atmosphere
 *   (AmbientBackground) is hidden while the skin is on (globals.css).
 */
export type FestiveRouteMood = 'full' | 'calm' | 'chat';

/** Route prefixes (matched per path segment) that stay calm. */
const CALM_ROUTES = [
    '/perpetuals', // perps trading: kline, order book, order form
    '/perps', // perps trader profiles: PnL charts, positions
    '/token', // token pages: kline and swap
    '/polymarket', // prediction market detail and trader profiles
    '/opinion', // Opinion market detail and profiles
    '/predictions', // prediction market lists, categories, leaderboard
    '/explore/prediction', // explore: prediction market odds
    '/explore/tokens', // explore: token prices
    '/signup', // full-bleed pixel-art scene with its own art direction: no flakes over it
] as const;

/** `pathname` without the locale prefix (`usePathname` from `#/esm/navigation.js`). */
export function resolveFestiveRouteMood(pathname: string): FestiveRouteMood {
    if (isRoutePathname(pathname, '/chat')) return 'chat';
    if (CALM_ROUTES.some((route) => isRoutePathname(pathname, route))) return 'calm';
    // Campaign pages embed prediction microsites with live odds in an iframe.
    if (isEventIframeShellPath(pathname)) return 'calm';
    return 'full';
}
