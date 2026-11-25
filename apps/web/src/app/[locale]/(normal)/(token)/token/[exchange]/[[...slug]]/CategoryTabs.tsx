'use client';

import { TokenCategory } from '@dimensiondev/enums';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type ReadonlyURLSearchParams, useSearchParams } from 'next/navigation.js';
import { type HTMLProps, memo, type ReactNode } from 'react';
import urlcat from 'urlcat';

import { SourceTabs } from '#/components/SourceTabs/index.js';
import { SourceTab } from '#/components/SourceTabs/SourceTab.js';
import { TakesFilterButton } from '#/components/Takes/TakesFilterButton.js';
import { usePathname } from '#/esm/navigation.js';
import { formatHolderCount } from '#/helpers/formatHolderMetrics.js';
import { useTokenHolders } from '#/hooks/useTokenHolders.js';
import { useTokenHoldersTarget, useTokenPageCategories } from '#/hooks/useTokenPageCategories.js';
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

export const CategoryTabs = memo<Props>(function CategoryTabs({ token, ...rest }) {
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
        [TokenCategory.Comments]: <Trans>Takes</Trans>,
    };

    const current = search.get('category');
    const category = current && categories.includes(current as TokenCategory) ? current : categories[0];

    return (
        <SourceTabs
            {...rest}
            trailing={category === TokenCategory.Comments ? <TakesFilterButton surface="token" /> : null}
        >
            {categories.map((x) => (
                <SourceTab
                    className="group flex !h-12 items-center whitespace-nowrap !p-0 text-base !leading-6 active:!bg-transparent"
                    key={x}
                    href={resolveTab(pathname, x, search)}
                    isActive={x === category}
                    replace
                    prefetch={false}
                    shallow
                    telemetryEventId={TAB_EVENT_IDS[x]}
                >
                    {/* hover/press surface padded away from the label instead of hugging it */}
                    <span
                        className={cn(
                            'rounded-lg px-3 py-1.5 transition-colors group-active:bg-main/10',
                            x === category ? '' : 'group-hover:bg-main/5 group-hover:text-main',
                        )}
                    >
                        {labels[x]}
                    </span>
                </SourceTab>
            ))}
        </SourceTabs>
    );
});
