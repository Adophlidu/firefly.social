'use client';

import MedalBronzeIcon from '@dimensiondev/assets/medal-bronze.svg';
import MedalGoldIcon from '@dimensiondev/assets/medal-gold.svg';
import MedalSilverIcon from '@dimensiondev/assets/medal-silver.svg';
import { CaretDownIcon } from '@dimensiondev/icons/CaretDownIcon';
import { formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { parseAsStringEnum, useQueryState } from 'nuqs';
import { memo } from 'react';
import type { Address } from 'viem';

import { fetchPerpsLeaderboard, PERPS_LEADERBOARD_STALE_MS } from '#/components/Perps/perpsLeaderboardQuery.js';
import { formatPerpsCompactNumber, formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { PerpsTraderIdentity } from '#/components/Perps/PerpsTraderIdentity.js';
import { WatchButton } from '#/components/Profile/WatchButton.js';
import { Link } from '#/esm/Link.js';
import type {
    PerpsLeaderboardSort,
    PerpsLeaderboardTrader,
    PerpsLeaderboardWindow,
} from '#/helpers/perps/buildPerpsLeaderboard.js';
import { RouteResolver } from '#/helpers/RouteResolver.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';

const SKELETON_KEYS = ['t0', 't1', 't2', 't3', 't4', 't5', 't6', 't7'] as const;

const windowParser = parseAsStringEnum<PerpsLeaderboardWindow>(['day', 'week', 'month', 'allTime']).withDefault('day');
const sortParser = parseAsStringEnum<PerpsLeaderboardSort>(['pnl', 'roi', 'volume']).withDefault('pnl');

function formatSignedUsd(value: number) {
    const { display, exact } = formatPerpsMarketUsd(Math.abs(value));
    const sign = value > 0 ? '+' : value < 0 ? '-' : '';
    return { display: `${sign}${display}`, exact: `${sign}${exact}` };
}

/**
 * All-time ROI of a small account runs to millions of percent, which no fixed column holds;
 * from 1,000% up the figure is shown compact (`+1.54M%`).
 */
function formatRoi(roi: number) {
    const percent = roi * 100;
    const exact = formatPerpsPercent(percent, { signed: true });
    const compact = formatPerpsCompactNumber(Math.abs(percent));
    if (!compact) return { display: exact, exact };
    return { display: `${percent > 0 ? '+' : '-'}${compact}%`, exact };
}

function resolveSignClassName(value: number) {
    return value > 0 ? 'text-success' : value < 0 ? 'text-fail' : 'text-second';
}

function getMedalIcon(rank: number) {
    if (rank === 1) return <MedalGoldIcon className="size-5 shrink-0" />;
    if (rank === 2) return <MedalSilverIcon className="size-5 shrink-0" />;
    if (rank === 3) return <MedalBronzeIcon className="size-5 shrink-0" />;
    return null;
}

export function PerpsLeaderboardSkeleton() {
    return (
        <div className="flex flex-col divide-y divide-line px-4">
            {SKELETON_KEYS.map((key) => (
                <div key={key} className="flex h-11 items-center gap-3">
                    <Skeleton className="h-4 w-6 rounded" />
                    <Skeleton className="h-4 flex-1 rounded" />
                    <Skeleton className="h-4 w-32 rounded" />
                    <Skeleton className="hidden h-4 w-24 rounded md:block" />
                </div>
            ))}
        </div>
    );
}

interface TraderRowProps {
    rank: number;
    trader: PerpsLeaderboardTrader;
    window: PerpsLeaderboardWindow;
    sort: PerpsLeaderboardSort;
    /** Signed-in viewers get a Follow control at the end of the row. */
    showFollow: boolean;
}

const TraderRow = memo(function TraderRow({ rank, trader, window, sort, showFollow }: TraderRowProps) {
    const { pnl, roi, volume } = trader.performances[window];
    const pnlText = formatSignedUsd(pnl);
    const roiText = formatRoi(roi);
    const pnlTitle = `${pnlText.exact} (${roiText.exact})`;
    const volumeText = formatPerpsMarketUsd(volume);
    const medal = getMedalIcon(rank);
    const isVolumeSort = sort === 'volume';

    const link = (
        <Link
            href={RouteResolver.perpsProfile(trader.address)}
            title={trader.address}
            className={cn(
                'flex min-w-0 flex-1 items-center gap-2 py-3 pl-4 text-sm',
                showFollow ? 'pr-2' : 'pr-4 transition-colors hover:bg-bg',
            )}
        >
            {/* The top three show a medal in the rank column; the number stays for screen readers. */}
            <span className="flex w-[30px] shrink-0 items-center text-sm font-bold tabular-nums leading-5 text-main">
                {medal ? <span className="sr-only">{rank}</span> : rank}
                {medal}
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <PerpsTraderIdentity
                    address={trader.address}
                    fallbackName={trader.displayName}
                    avatarSize={24}
                    nameClassName="font-semibold leading-5 text-main"
                />
            </div>
            {/* Narrow mobile layout: stack primary metric over secondary */}
            <div className="flex shrink-0 flex-col items-end whitespace-nowrap tabular-nums md:hidden">
                {isVolumeSort ? (
                    <>
                        <span className="text-sm font-medium leading-5 text-main" title={volumeText.exact}>
                            {volumeText.display}
                        </span>
                        <span className="text-xs leading-4 text-second">
                            {pnlText.display} <span className={resolveSignClassName(roi)}>({roiText.display})</span>
                        </span>
                    </>
                ) : (
                    <>
                        <span className="text-sm font-medium leading-5" title={pnlTitle}>
                            <span className="text-main">{pnlText.display}</span>{' '}
                            <span className={resolveSignClassName(roi)}>({roiText.display})</span>
                        </span>
                        <span className="text-xs leading-4 text-second" title={volumeText.exact}>
                            <Trans>Vol {volumeText.display}</Trans>
                        </span>
                    </>
                )}
            </div>
            {/* Desktop columns aligned with sticky filter header */}
            <div className="hidden items-center gap-1.5 whitespace-nowrap text-right tabular-nums md:flex">
                <div className="w-[144px] shrink-0 text-sm leading-5" title={pnlTitle}>
                    <span className="font-medium text-main">{pnlText.display}</span>{' '}
                    <span className={resolveSignClassName(roi)}>({roiText.display})</span>
                </div>
                <span
                    className={cn(
                        'w-[88px] shrink-0 text-sm leading-5',
                        isVolumeSort ? 'font-medium text-main' : 'text-second',
                    )}
                    title={volumeText.exact}
                >
                    {volumeText.display}
                </span>
            </div>
        </Link>
    );

    if (!showFollow) return link;

    // The Follow button sits beside the link, not inside it: a button in an anchor would also navigate.
    return (
        <div className="flex items-center transition-colors hover:bg-bg">
            {link}
            <WatchButton variant="icon" address={trader.address as Address} className="mr-4 shrink-0" />
        </div>
    );
});

/**
 * Global Perps Leaderboard (`/perps/leaderboard`): Hyperliquid's top 100 traders by
 * window and sort metric (`pnl`, `roi`, `volume`). Each row opens the trader's Perps profile.
 */
export const PerpsLeaderboardPage = memo(function PerpsLeaderboardPage() {
    const [window, setWindow] = useQueryState('window', windowParser);
    const [sort, setSort] = useQueryState('sort', sortParser);
    const isLogin = useIsLogin();
    const { data, isPending, isError } = useQuery({
        queryKey: ['perps', 'leaderboard'],
        queryFn: fetchPerpsLeaderboard,
        staleTime: PERPS_LEADERBOARD_STALE_MS,
    });

    const windows: Array<{ value: PerpsLeaderboardWindow; label: string }> = [
        { value: 'day', label: t`Today` },
        { value: 'week', label: t`Week` },
        { value: 'month', label: t`Month` },
        { value: 'allTime', label: t`All` },
    ];

    const handleWindowChange = (value: PerpsLeaderboardWindow) => {
        void setWindow(value);
        globalThis.scrollTo?.({ top: 0 });
    };

    const handleSortChange = (value: PerpsLeaderboardSort) => {
        void setSort(value);
        globalThis.scrollTo?.({ top: 0 });
    };

    const isPnlSort = sort === 'pnl';
    const isRoiSort = sort === 'roi';
    const isVolumeSort = sort === 'volume';

    return (
        <div className="flex flex-col">
            <div className="sticky top-[60px] z-20 border-b border-line bg-primaryBottom px-4 pb-2.5 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                    <Tabs<PerpsLeaderboardWindow> value={window} variant="solid" onChange={handleWindowChange}>
                        {windows.map(({ value, label }) => (
                            <Tab key={value} value={value}>
                                {label}
                            </Tab>
                        ))}
                    </Tabs>
                    <div role="group" aria-label={t`Sort by`} className="ml-auto flex items-center gap-3 md:gap-1.5">
                        <div className="flex shrink-0 items-center justify-end gap-0.5 text-xs leading-4 md:w-[144px]">
                            <ClickableButton
                                type="button"
                                aria-pressed={isPnlSort}
                                onClick={() => handleSortChange('pnl')}
                                className={cn(
                                    'inline-flex items-center gap-0.5 rounded py-1 transition-colors hover:text-main',
                                    isPnlSort ? 'font-bold text-main' : 'font-medium text-second',
                                )}
                            >
                                <CaretDownIcon
                                    variant="filled"
                                    className={cn('size-3 shrink-0', { 'opacity-40': !isPnlSort })}
                                />
                                <span>
                                    <Trans>Profit/Loss</Trans>
                                </span>
                            </ClickableButton>
                            <span className="text-second">(</span>
                            <ClickableButton
                                type="button"
                                aria-pressed={isRoiSort}
                                onClick={() => handleSortChange('roi')}
                                className={cn(
                                    'inline-flex items-center gap-0.5 rounded py-1 transition-colors hover:text-main',
                                    isRoiSort ? 'font-bold text-main' : 'font-medium text-second',
                                )}
                            >
                                <CaretDownIcon
                                    variant="filled"
                                    className={cn('size-3 shrink-0', { 'opacity-40': !isRoiSort })}
                                />
                                <span>
                                    <Trans>ROI</Trans>
                                </span>
                            </ClickableButton>
                            <span className="text-second">)</span>
                        </div>
                        <ClickableButton
                            type="button"
                            aria-pressed={isVolumeSort}
                            onClick={() => handleSortChange('volume')}
                            className={cn(
                                'flex shrink-0 items-center justify-end gap-0.5 rounded py-1 text-xs leading-4 transition-colors hover:text-main md:w-[88px]',
                                isVolumeSort ? 'font-bold text-main' : 'font-medium text-second',
                            )}
                        >
                            <CaretDownIcon
                                variant="filled"
                                className={cn('size-3 shrink-0', { 'opacity-40': !isVolumeSort })}
                            />
                            <span>
                                <Trans>Volume</Trans>
                            </span>
                        </ClickableButton>
                        {/* Keeps the sort labels over their columns when rows end with a Follow button. */}
                        {isLogin ? <span aria-hidden className="hidden w-[34px] shrink-0 md:block" /> : null}
                    </div>
                </div>
            </div>

            {isError ? (
                <NoResultsFallback
                    size="md"
                    message={
                        <span role="alert">
                            <Trans>Failed to load top traders</Trans>
                        </span>
                    }
                />
            ) : isPending ? (
                <PerpsLeaderboardSkeleton />
            ) : !data.rankings[window][sort].length ? (
                <NoResultsFallback size="md" message={<Trans>No traders on the leaderboard yet</Trans>} />
            ) : (
                <div className="flex flex-col py-1">
                    {data.rankings[window][sort].map((index, position) => (
                        <TraderRow
                            key={data.traders[index].address}
                            rank={position + 1}
                            trader={data.traders[index]}
                            window={window}
                            sort={sort}
                            showFollow={isLogin}
                        />
                    ))}
                </div>
            )}
        </div>
    );
});
