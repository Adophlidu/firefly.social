import { IS_PRODUCTION } from '@dimensiondev/constants';

/** Sub-tabs of the Firefly account profile (`/profile/firefly/:uid/:tab`); Portfolio is the bare URL. */
export enum FireflyProfileTab {
    Portfolio = 'portfolio',
    Assets = 'assets',
    Takes = 'takes',
    Trades = 'trades',
}

// Takes has no data yet (FW-8362), so it stays out of production; its URL 404s there too.
export const FIREFLY_PROFILE_TABS: readonly FireflyProfileTab[] = [
    FireflyProfileTab.Portfolio,
    FireflyProfileTab.Assets,
    ...(IS_PRODUCTION ? [] : [FireflyProfileTab.Takes]),
    FireflyProfileTab.Trades,
];

export function isFireflyProfileTab(value: string): value is FireflyProfileTab {
    return (FIREFLY_PROFILE_TABS as readonly string[]).includes(value);
}

/** Pill sub-tabs of Assets (`/profile/firefly/:uid/assets/:filter`). */
export enum FireflyAssetsFilter {
    Crypto = 'crypto',
    Stocks = 'stocks',
    Predictions = 'predictions',
    Perps = 'perps',
    Collections = 'collections',
}

// Collections has no data yet (FW-8362), so it stays out of production; its URL 404s there too.
export const FIREFLY_ASSETS_FILTERS: readonly FireflyAssetsFilter[] = [
    FireflyAssetsFilter.Crypto,
    FireflyAssetsFilter.Stocks,
    FireflyAssetsFilter.Predictions,
    FireflyAssetsFilter.Perps,
    ...(IS_PRODUCTION ? [] : [FireflyAssetsFilter.Collections]),
];

export function isFireflyAssetsFilter(value: string): value is FireflyAssetsFilter {
    return (FIREFLY_ASSETS_FILTERS as readonly string[]).includes(value);
}

/** Pill sub-tabs of Trades (`/profile/firefly/:uid/trades/:filter`). */
export enum FireflyTradesFilter {
    Tokens = 'tokens',
    Predictions = 'predictions',
    Perps = 'perps',
}

export const FIREFLY_TRADES_FILTERS: readonly FireflyTradesFilter[] = Object.values(FireflyTradesFilter);

export function isFireflyTradesFilter(value: string): value is FireflyTradesFilter {
    return (FIREFLY_TRADES_FILTERS as readonly string[]).includes(value);
}
