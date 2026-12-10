'use client';

import MedalBronzeIcon from '@dimensiondev/assets/medal-bronze.svg';
import MedalGoldIcon from '@dimensiondev/assets/medal-gold.svg';
import MedalSilverIcon from '@dimensiondev/assets/medal-silver.svg';
import { formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from '@dimensiondev/ui/Select';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useState } from 'react';

import { fetchPerpsLeaderboard, PERPS_LEADERBOARD_STALE_MS } from '#/components/Perps/perpsLeaderboardQuery.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { Link } from '#/esm/Link.js';
import type {
    PerpsLeaderboardSort,
    PerpsLeaderboardTrader,
    PerpsLeaderboardWindow,
} from '#/helpers/perps/buildPerpsLeaderboard.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';

const SKELETON_KEYS = ['lb0', 'lb1', 'lb2', 'lb3', 'lb4', 'lb5', 'lb6', 'lb7'] as const;

const WINDOWS: Array<{ value: PerpsLeaderboardWindow; label: () => string }> = [
    { value: 'day', label: () => t`24H` },
    { value: 'week', label: () => t`7D` },
    { value: 'month', label: () => t`30D` },
    { value: 'allTime', label: () => t`All` },
];

function formatSignedUsd(value: number) {
    const { display, exact } = formatPerpsMarketUsd(Math.abs(value));
    const sign = value > 0 ? '+' : value < 0 ? '-' : '';
    return { display: `${sign}${display}`, exact: `${sign}${exact}` };
}

function resolveSignClassName(value: number) {
    return value > 0 ? 'text-success' : value < 0 ? 'text-fail' : 'text-second';
}

function getMedalIcon(rank: number) {
    if (rank === 1) return <MedalGoldIcon className="size-3.5 shrink-0" />;
    if (rank === 2) return <MedalSilverIcon className="size-3.5 shrink-0" />;
    if (rank === 3) return <MedalBronzeIcon className="size-3.5 shrink-0" />;
    return null;
}

const CompactTraderRow = memo(function CompactTraderRow({
    rank,
    trader,
    window,
    sort,
}: {
    rank: number;
    trader: PerpsLeaderboardTrader;
    window: PerpsLeaderboardWindow;
    sort: PerpsLeaderboardSort;
}) {
    const { pnl, roi, volume } = trader.performances[window];
    const medal = getMedalIcon(rank);

    let metricDisplay: string;
    let metricTitle: string | undefined;
    let metricClassName: string;

    if (sort === 'pnl') {
        const formatted = formatSignedUsd(pnl);
        metricDisplay = formatted.display;
        metricTitle = formatted.exact;
        metricClassName = resolveSignClassName(pnl);
    } else if (sort === 'roi') {
        metricDisplay = formatPerpsPercent(roi * 100, { signed: true });
        metricClassName = resolveSignClassName(roi);
    } else {
        const formatted = formatPerpsMarketUsd(volume);
        metricDisplay = formatted.display;
        metricTitle = formatted.exact;
        metricClassName = 'text-main';
    }

    return (
        <Link
            href={RouteResolver.perpsProfile(trader.address)}
            title={trader.address}
            className="flex h-11 items-center gap-2 border-b border-line px-3 text-xs transition-colors hover:bg-lightBg"
        >
            <span className="w-5 shrink-0 text-center font-bold tabular-nums text-third">{rank}</span>
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                {medal}
                <span className="truncate font-semibold text-main">
                    {trader.displayName ?? formatAddressEthereum(trader.address, 4)}
                </span>
            </div>
            <span className={cn('shrink-0 font-semibold tabular-nums', metricClassName)} title={metricTitle}>
                {metricDisplay}
            </span>
        </Link>
    );
});

export const PerpsCompactLeaderboard = memo(function PerpsCompactLeaderboard() {
    const [window, setWindow] = useState<PerpsLeaderboardWindow>('day');
    const [sort, setSort] = useState<PerpsLeaderboardSort>('pnl');

    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['perps', 'leaderboard'],
        queryFn: fetchPerpsLeaderboard,
        staleTime: PERPS_LEADERBOARD_STALE_MS,
    });

    const rankedIndexes = data?.rankings[window]?.[sort] ?? [];

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-2.5 py-2">
                <div role="tablist" aria-label={t`Leaderboard timeframe`} className="flex items-center gap-0.5">
                    {WINDOWS.map((item) => {
                        const active = window === item.value;
                        return (
                            <button
                                key={item.value}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                className={cn(
                                    'rounded-md px-2 py-1 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-highlight',
                                    active ? 'bg-lightBg text-main' : 'text-third hover:text-main',
                                )}
                                onClick={() => setWindow(item.value)}
                            >
                                {item.label()}
                            </button>
                        );
                    })}
                </div>
                <SelectRoot value={sort} onValueChange={(value) => setSort(value as PerpsLeaderboardSort)}>
                    <SelectTrigger
                        aria-label={t`Sort leaderboard by`}
                        className="h-7 w-auto min-w-[82px] gap-1.5 rounded-lg px-2 py-0 text-xs font-semibold"
                    >
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                        <SelectItem value="pnl">
                            <Trans>Pnl</Trans>
                        </SelectItem>
                        <SelectItem value="roi">
                            <Trans>ROI</Trans>
                        </SelectItem>
                        <SelectItem value="volume">
                            <Trans>Volume</Trans>
                        </SelectItem>
                    </SelectContent>
                </SelectRoot>
            </div>

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto">
                {isPending ? (
                    <div role="status" aria-label={t`Loading leaderboard`} className="flex flex-col gap-2 p-3">
                        {SKELETON_KEYS.map((key) => (
                            <Skeleton key={key} className="h-8 w-full rounded-lg" />
                        ))}
                    </div>
                ) : isError ? (
                    <LoadErrorFallback
                        size="sm"
                        fill
                        message={<Trans>Failed to load leaderboard</Trans>}
                        onRetry={() => void refetch()}
                    />
                ) : rankedIndexes.length && data ? (
                    <div className="flex flex-col">
                        {rankedIndexes.map((traderIndex, index) => {
                            const trader = data.traders[traderIndex];
                            if (!trader) return null;
                            return (
                                <CompactTraderRow
                                    key={trader.address}
                                    rank={index + 1}
                                    trader={trader}
                                    window={window}
                                    sort={sort}
                                />
                            );
                        })}
                    </div>
                ) : (
                    <NoResultsFallback size="sm" fill message={<Trans>No traders found</Trans>} />
                )}
            </div>
        </div>
    );
});
