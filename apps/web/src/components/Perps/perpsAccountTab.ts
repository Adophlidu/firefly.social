import { parseAsStringEnum } from 'nuqs';

import { toPerpsMarketPath } from '#/components/Perps/marketSelection.js';

const PERPS_ACCOUNT_TABS = ['positions', 'orders', 'history', 'comments'] as const;

export type PerpsAccountTab = (typeof PERPS_ACCOUNT_TABS)[number];

export const perpsAccountTabParser = parseAsStringEnum<PerpsAccountTab>([...PERPS_ACCOUNT_TABS])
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
