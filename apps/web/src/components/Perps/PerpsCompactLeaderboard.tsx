'use client';

import MedalBronzeIcon from '@dimensiondev/assets/medal-bronze.svg';
import MedalGoldIcon from '@dimensiondev/assets/medal-gold.svg';
import MedalSilverIcon from '@dimensiondev/assets/medal-silver.svg';
import { useEverSeen } from '@dimensiondev/hooks/useEverSeen';
import { CandlestickIcon } from '@dimensiondev/icons/CandlestickIcon';
import { UserCheckIcon } from '@dimensiondev/icons/UserCheckIcon';
import { formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { SelectContent, SelectItem, SelectRoot, SelectTrigger, SelectValue } from '@dimensiondev/ui/Select';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { useQueryState } from 'nuqs';
import { memo, useCallback, useState } from 'react';
import type { Address } from 'viem';

import { fetchPerpsLeaderboard, PERPS_LEADERBOARD_STALE_MS } from '#/components/Perps/perpsLeaderboardQuery.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsShowMoreButton } from '#/components/Perps/PerpsShowMoreButton.js';
import { PerpsTraderIdentity } from '#/components/Perps/PerpsTraderIdentity.js';
import { perpsTraderParser } from '#/components/Perps/perpsTraderOverlay.js';
import { WatchButton } from '#/components/Profile/WatchButton.js';
import { Link } from '#/esm/Link.js';
import type {
    PerpsLeaderboardSort,
    PerpsLeaderboardTrader,
    PerpsLeaderboardWindow,
} from '#/helpers/perps/buildPerpsLeaderboard.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useIsFollowingWallet } from '#/hooks/useIsFollowingWallet.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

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
    if (rank === 1) return <MedalGoldIcon className="size-4 shrink-0" />;
    if (rank === 2) return <MedalSilverIcon className="size-4 shrink-0" />;
    if (rank === 3) return <MedalBronzeIcon className="size-4 shrink-0" />;
    return null;
}

const CompactTraderRow = memo(function CompactTraderRow({
    rank,
    trader,
    window,
    sort,
    showFollow,
    shownOnChart,
    onToggleChart,
}: {
    rank: number;
    trader: PerpsLeaderboardTrader;
    window: PerpsLeaderboardWindow;
    sort: PerpsLeaderboardSort;
    showFollow: boolean;
    /** This trader's fills are the ones drawn on the chart (`?trader=`). */
    shownOnChart: boolean;
    onToggleChart: (address: string) => void;
}) {
    const { pnl, roi, volume } = trader.performances[window];
    const medal = getMedalIcon(rank);
    // Ask only for rows that reached the viewport: the list renders all 100 traders at once.
    const [seen, ref] = useEverSeen<HTMLDivElement>();
    const { data: isFollowing } = useIsFollowingWallet(trader.address, showFollow && seen);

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

    const link = (
        <Link
            href={RouteResolver.perpsProfile(trader.address)}
            title={trader.address}
            className="flex h-11 min-w-0 flex-1 items-center gap-2 px-3 text-xs"
        >
            {/* The top three show a medal in the rank column; the number stays for screen readers. */}
            <span className="flex w-5 shrink-0 items-center justify-center font-bold tabular-nums text-third">
                {medal ? <span className="sr-only">{rank}</span> : rank}
                {medal}
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <PerpsTraderIdentity
                    address={trader.address}
                    fallbackName={trader.displayName}
                    nameClassName="font-semibold text-main"
                />
                {isFollowing ? (
                    <UserCheckIcon role="img" aria-label={t`Following`} className="size-3.5 shrink-0 text-second" />
                ) : null}
            </div>
            <span className={cn('shrink-0 font-semibold tabular-nums', metricClassName)} title={metricTitle}>
                {metricDisplay}
            </span>
        </Link>
    );

    // The controls sit beside the link, not inside it: a button nested in an anchor is invalid.
    // They take no room until the row is hovered or focused, so the metric column stays flush right;
    // a followed trader is marked beside the name instead. Touch devices cannot hover and always
    // show them, and the trader shown on the chart keeps them open so the active toggle stays
    // visible. Showing trades works signed out; Follow needs a login.
    return (
        <div ref={ref} className="group flex items-center border-b border-line transition-colors hover:bg-lightBg">
            {link}
            <div
                className={cn(
                    'flex shrink-0 items-center gap-1 overflow-hidden transition-[width] duration-150 motion-reduce:transition-none [@media(hover:none)]:h-11 [@media(hover:none)]:justify-center',
                    showFollow
                        ? 'group-focus-within:w-[4.5rem] group-hover:w-[4.5rem] [@media(hover:none)]:w-[4.5rem]'
                        : 'group-focus-within:w-10 group-hover:w-10 [@media(hover:none)]:w-10',
                    shownOnChart ? (showFollow ? 'w-[4.5rem]' : 'w-10') : 'w-0',
                )}
            >
                <IconButton
                    icon={CandlestickIcon}
                    className="relative [@media(pointer:coarse)]:after:absolute [@media(pointer:coarse)]:after:-inset-1 [@media(pointer:coarse)]:after:content-['']"
                    label={shownOnChart ? t`Hide trades on chart` : t`Show trades on chart`}
                    aria-pressed={shownOnChart}
                    iconProps={shownOnChart ? { variant: 'filled' } : undefined}
                    onClick={() => onToggleChart(trader.address)}
                />
                {showFollow ? <WatchButton variant="icon" address={trader.address as Address} /> : null}
            </div>
        </div>
    );
});

interface Props {
    /** Lists this many traders and grows on request, for a panel that scrolls with the page. */
    pageSize?: number;
    /** The trades were just drawn on the chart, which this panel hides on a phone. */
    onShowOnChart?: () => void;
}

export const PerpsCompactLeaderboard = memo(function PerpsCompactLeaderboard({ pageSize, onShowOnChart }: Props) {
    // The size at opening: a browser bar that slides away must not add rows under the finger.
    const [firstPage] = useState(pageSize);
    const [limit, setLimit] = useState(firstPage ?? Number.POSITIVE_INFINITY);
    const [window, setWindow] = useState<PerpsLeaderboardWindow>('day');
    const [sort, setSort] = useState<PerpsLeaderboardSort>('pnl');
    const isLogin = useIsLogin();
    const [chartTrader, setChartTrader] = useQueryState('trader', perpsTraderParser);
    const toggleChartTrader = useCallback(
        (address: string) => {
            const next = address.toLowerCase() as `0x${string}`;
            const isShown = chartTrader === next;
            void setChartTrader(isShown ? null : next);
            if (!isShown) onShowOnChart?.();
        },
        [chartTrader, onShowOnChart, setChartTrader],
    );

    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['perps', 'leaderboard'],
        queryFn: fetchPerpsLeaderboard,
        staleTime: PERPS_LEADERBOARD_STALE_MS,
    });

    const rankedIndexes = data?.rankings[window]?.[sort] ?? [];

    return (
        <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-2.5 py-2 max-lg:px-3">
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
                                    'rounded-md px-2 py-1 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-highlight max-lg:h-9 max-lg:min-w-11 max-lg:rounded-lg',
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
                        className="h-7 w-auto min-w-[82px] gap-1.5 rounded-lg px-2 py-0 text-xs font-semibold max-lg:h-9"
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

            <div className={cn('flex-1', { 'no-scrollbar min-h-0 overflow-y-auto': !pageSize })}>
                {isPending ? (
                    <div
                        role="status"
                        aria-label={t`Loading leaderboard`}
                        className={cn('flex flex-col', firstPage ? 'gap-[13px] px-3 py-1.5' : 'gap-2 p-3')}
                    >
                        {SKELETON_KEYS.slice(0, firstPage).map((key) => (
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
                        {rankedIndexes.slice(0, limit).map((traderIndex, index) => {
                            const trader = data.traders[traderIndex];
                            if (!trader) return null;
                            return (
                                <CompactTraderRow
                                    key={trader.address}
                                    rank={index + 1}
                                    trader={trader}
                                    window={window}
                                    sort={sort}
                                    showFollow={isLogin}
                                    shownOnChart={chartTrader === trader.address.toLowerCase()}
                                    onToggleChart={toggleChartTrader}
                                />
                            );
                        })}
                        {firstPage && rankedIndexes.length > limit ? (
                            <PerpsShowMoreButton onClick={() => setLimit((current) => current + 20)} />
                        ) : null}
                    </div>
                ) : (
                    <NoResultsFallback size="sm" fill message={<Trans>No traders found</Trans>} />
                )}
            </div>
        </div>
    );
});
