import { parseAsStringEnum } from 'nuqs';

import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';

const PERPS_ACCOUNT_TABS = ['positions', 'orders', 'history', 'comments', 'traders'] as const;

export type PerpsAccountTab = (typeof PERPS_ACCOUNT_TABS)[number];

// With trading-page comments disabled the parser rejects the value, so a deep link
// to ?accountTab=comments falls back to the default tab.
const selectableTabs = FEATURE_FLAGS.comments
    ? [...PERPS_ACCOUNT_TABS]
    : PERPS_ACCOUNT_TABS.filter((tab) => tab !== 'comments');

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
