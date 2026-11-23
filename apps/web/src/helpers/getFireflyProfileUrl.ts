import urlcat from 'urlcat';

import { FireflyAssetsFilter, FireflyProfileTab, FireflyTradesFilter } from '#/constants/fireflyProfile.js';

const DEFAULT_FILTERS: ReadonlyArray<FireflyAssetsFilter | FireflyTradesFilter> = [
    FireflyAssetsFilter.Crypto,
    FireflyTradesFilter.Tokens,
];

/**
 * `/profile/firefly/:uid[/:tab[/:filter]]`. Portfolio is the bare URL; the default sub-tab of Assets
 * (crypto) and Trades (tokens) is the bare tab URL.
 */
export function getFireflyProfileUrl(
    uid: string,
    tab?: FireflyProfileTab,
    filter?: FireflyAssetsFilter | FireflyTradesFilter,
) {
    if (!tab || tab === FireflyProfileTab.Portfolio) return urlcat('/profile/firefly/:uid', { uid });
    if (!filter || DEFAULT_FILTERS.includes(filter)) return urlcat('/profile/firefly/:uid/:tab', { uid, tab });
    return urlcat('/profile/firefly/:uid/:tab/:filter', { uid, tab, filter });
}
