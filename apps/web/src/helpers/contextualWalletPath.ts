import { PageRoute } from '@dimensiondev/enums';
import { toPerpsWalletPath } from '@dimensiondev/iframe-bridge';
import { isRoutePathname } from '@dimensiondev/utils/isRoutePathname';
import { stripLocalePathname } from '@dimensiondev/utils/stripLocalePathname';

import { CARDS_WALLET_PATH } from '#/constants/cards.js';
import { PREDICTION_PROFILE_WALLET_PATH } from '#/helpers/prediction/eventContextualWalletPath.js';

// The /perpetuals/<coin> page route; the coin segment is URI-encoded (see toPerpsMarketPath).
const PERPS_MARKET_ROUTE_PATTERN = /^\/perpetuals\/([^/]+)\/?$/;
// Locale-prefixed (e.g. /zh-Hans/perpetuals/BTC) and bare pathnames must behave identically.
const PREDICTIONS_ROUTE = '/predictions';
const EXPLORE_PREDICTION_ROUTE = '/explore/prediction';
const FOLLOWING_PREDICTIONS_ROUTE = '/following/predictions';

type ContextualWalletPathGetter = () => string | undefined;

// Data-driven contexts (the event detail page) register a getter instead of a fixed path, so the
// wallet target is computed lazily at click time from the freshest page data. `undefined` clears.
let contextualWalletPathGetter: ContextualWalletPathGetter | undefined;

export function setContextualWalletPathGetter(getter?: ContextualWalletPathGetter): void {
    contextualWalletPathGetter = getter;
}

export function getRegisteredContextualWalletPath(): string | undefined {
    return contextualWalletPathGetter?.();
}

// Local mirror of resolvePerpsMarketRouteParam (#/components/Perps/marketSelection.ts) — the
// architecture rules keep helpers below the components layer. Normalizes a route segment to the
// `COIN-USDC` form the wallet's place-order intent expects; `null` when the segment is unusable.
function resolvePerpsCoinFromRouteParam(coin: string): string | null {
    let decodedCoin: string;
    try {
        decodedCoin = decodeURIComponent(coin);
    } catch {
        return null;
    }

    if (!decodedCoin || decodedCoin.toUpperCase().endsWith('-USDC')) return null;
    return `${decodedCoin}-USDC`;
}

function getContextualPerpsWalletPath(pathname: string): string | undefined {
    const segment = pathname.match(PERPS_MARKET_ROUTE_PATTERN)?.[1];
    const coin = segment ? resolvePerpsCoinFromRouteParam(segment) : null;
    // An unresolvable segment (undecodable, already -USDC-suffixed, or a deeper path the page
    // itself 404s on) opens the wallet normally instead of guessing a market.
    if (!coin) return undefined;
    return toPerpsWalletPath(
        { kind: 'place-order', coin, direction: 'buy', requestId: crypto.randomUUID() },
        { openId: crypto.randomUUID() },
    );
}

/**
 * Resolve the in-wallet path the globally docked Firefly Wallet should open on for the given web
 * pathname (FW-8151): prediction surfaces open the Prediction Profile, a perps market opens its
 * order panel pre-set to Buy/Long, cards surfaces open the Cards account page. Returns `undefined` for a normal (non-contextual) wallet open.
 */
export function getContextualWalletPathForPathname(pathname: string): string | undefined {
    // Normalize: drop a leading locale segment and trailing slashes so route matching behaves the
    // same for /zh-Hans/perpetuals/BTC, /perpetuals/BTC and /perpetuals/BTC/.
    const normalizedPathname = stripLocalePathname(pathname).replace(/\/+$/, '') || '/';

    if (
        isRoutePathname(normalizedPathname, PREDICTIONS_ROUTE, true) ||
        isRoutePathname(normalizedPathname, FOLLOWING_PREDICTIONS_ROUTE, true) ||
        isRoutePathname(normalizedPathname, PageRoute.PredictionCategory) ||
        isRoutePathname(normalizedPathname, EXPLORE_PREDICTION_ROUTE)
    ) {
        return PREDICTION_PROFILE_WALLET_PATH;
    }
    if (normalizedPathname.startsWith(PageRoute.Perpetuals)) {
        return getContextualPerpsWalletPath(normalizedPathname);
    }
    if (isRoutePathname(normalizedPathname, PageRoute.Cards)) {
        return CARDS_WALLET_PATH;
    }
    return undefined;
}
