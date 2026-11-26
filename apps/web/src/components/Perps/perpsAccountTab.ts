import { parseAsStringEnum } from 'nuqs';

import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

/** The Takes tab; its `?accountTab=` value stays `comments` so old links keep opening it. */
export const PERPS_TAKES_TAB = 'comments';

const PERPS_ACCOUNT_TABS = ['positions', 'orders', 'history', PERPS_TAKES_TAB, 'traders'] as const;

export type PerpsAccountTab = (typeof PERPS_ACCOUNT_TABS)[number];

// With Takes disabled the parser rejects the value, so a deep link
// to ?accountTab=comments falls back to the default tab.
const selectableTabs = FEATURE_FLAGS.takes
    ? [...PERPS_ACCOUNT_TABS]
    : PERPS_ACCOUNT_TABS.filter((tab) => tab !== PERPS_TAKES_TAB);

export const perpsAccountTabParser = parseAsStringEnum<PerpsAccountTab>(selectableTabs)
    .withDefault('orders')
    .withOptions({ history: 'replace', shallow: true });

export function resolvePerpsMarketPath(
    coin: string,
    accountTab: PerpsAccountTab,
    currentSearch?: Pick<URLSearchParams, 'toString'>,
) {
    const search = new URLSearchParams(currentSearch?.toString());
    search.set('accountTab', accountTab);
    return `${toPerpsMarketPath(coin)}?${search.toString()}`;
}
