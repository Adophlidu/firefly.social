'use client';

import { TokenCategory } from '@dimensiondev/enums';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type ReadonlyURLSearchParams, useSearchParams } from 'next/navigation.js';
import { type HTMLProps, memo, type ReactNode } from 'react';
import urlcat from 'urlcat';

import { Link } from '#/components/Link.js';
import { TakesFilterButton } from '#/components/Takes/TakesFilterButton.js';
import { usePathname } from '#/esm/navigation.js';
import { formatHolderCount } from '#/helpers/formatHolderMetrics.js';
import { useTokenHolders } from '#/hooks/useTokenHolders.js';
import { useTokenHoldersTarget, useTokenPageCategories } from '#/hooks/useTokenPageCategories.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { CoinGeckoToken } from '#/providers/types/CoinGecko.js';
import { EventId } from '#/providers/types/Telemetry.js';

interface Props extends Omit<HTMLProps<HTMLDivElement>, 'size'> {
    token: CoinGeckoToken;
}

const TAB_EVENT_IDS: Partial<Record<TokenCategory, EventId>> = {
    [TokenCategory.Transactions]: EventId.TOKEN_DETAIL_TRANSACTIONS_CLICK,
    [TokenCategory.Feeds]: EventId.TOKEN_DETAIL_POSTS_CLICK,
    [TokenCategory.Holders]: EventId.TOKEN_DETAIL_HOLDERS_CLICK,
};

function resolveTab(pathname: string, category: TokenCategory, params: ReadonlyURLSearchParams) {
    return urlcat(pathname, { ...Object.fromEntries(params), category });
}

export const CategoryTabs = memo<Props>(function CategoryTabs({ token, className, ...rest }) {
    const search = useSearchParams();
    const pathname = usePathname();

    const categories = useTokenPageCategories(token);
    const holdersTarget = useTokenHoldersTarget(token);
    const { data: holders } = useTokenHolders(holdersTarget);

    const labels: Record<TokenCategory, ReactNode> = {
        [TokenCategory.Transactions]: <Trans>Transactions</Trans>,
        [TokenCategory.Feeds]: <Trans>Posts</Trans>,
        [TokenCategory.About]: <Trans>About</Trans>,
        [TokenCategory.Holders]: holders?.holders_count ? (
            t`Holders (${formatHolderCount(holders.holders_count)})`
        ) : (
            <Trans>Holders</Trans>
        ),
        [TokenCategory.Takes]: <Trans>Takes</Trans>,
    };

    const current = search.get('category');
    const category = current && categories.includes(current as TokenCategory) ? current : categories[0];

    return (
        <div
            {...rest}
            className={cn(
                'flex w-full items-center justify-between gap-2 border-b border-line bg-primaryBottom px-3 py-2',
                className,
            )}
        >
            <Tabs value={category} onChange={() => {}} variant="filled">
                {categories.map((x) => (
                    <Tab
                        key={x}
                        component={Link}
                        value={x}
                        href={resolveTab(pathname, x, search)}
                        replace
                        prefetch={false}
                        shallow
                        onClick={() => {
                            const eventId = TAB_EVENT_IDS[x];
                            if (eventId) TelemetryProvider.captureEventInSafe(eventId, {});
                        }}
                    >
                        {labels[x]}
                    </Tab>
                ))}
            </Tabs>
            {category === TokenCategory.Takes ? (
                <div className="flex shrink-0 items-center">
                    <TakesFilterButton surface="token" />
                </div>
            ) : null}
        </div>
    );
});
