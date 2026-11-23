'use client';

import { Source, WalletProfileCategory } from '@dimensiondev/enums';
import { ArrowDownIcon } from '@dimensiondev/icons/ArrowDownIcon';
import { formatPerpsPercent } from '@dimensiondev/perps-core/utils';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type ReactNode, useState } from 'react';

import { fetchPerpsLeaderboard, PERPS_LEADERBOARD_STALE_MS } from '#/components/Perps/perpsLeaderboardQuery.js';
import { formatPerpsMarketUsd } from '#/components/Perps/perpsNumberPresentation.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { Link } from '#/esm/Link.js';
import { getProfileUrl } from '#/helpers/getProfileUrl.js';
import type {
    PerpsLeaderboardSort,
    PerpsLeaderboardTrader,
    PerpsLeaderboardWindow,
} from '#/helpers/perps/buildPerpsLeaderboard.js';

const SKELETON_KEYS = ['t0', 't1', 't2', 't3', 't4', 't5'] as const;

function formatSignedUsd(value: number) {
    const { display, exact } = formatPerpsMarketUsd(Math.abs(value));
    const sign = value > 0 ? '+' : value < 0 ? '-' : '';
    return { display: `${sign}${display}`, exact: `${sign}${exact}` };
}

function resolveSignClassName(value: number) {
    return value > 0 ? 'text-success' : value < 0 ? 'text-fail' : undefined;
}

interface SortHeaderProps {
    sort: PerpsLeaderboardSort;
    active: PerpsLeaderboardSort;
    className: string;
    children: ReactNode;
    onSort: (sort: PerpsLeaderboardSort) => void;
}

function SortHeader({ sort, active, className, children, onSort }: SortHeaderProps) {
    const selected = sort === active;
    return (
        <th className={cn(className, 'font-normal')} aria-sort={selected ? 'descending' : undefined}>
            <button
                type="button"
                className={cn(
                    'inline-flex items-center gap-0.5 rounded outline-none hover:text-main focus-visible:ring-2 focus-visible:ring-highlight',
                    { 'font-bold text-main': selected },
                )}
                onClick={() => onSort(sort)}
            >
                {children}
                <ArrowDownIcon className={cn('size-3', { invisible: !selected })} />
            </button>
        </th>
    );
}

interface TraderRowProps {
    rank: number;
    trader: PerpsLeaderboardTrader;
    window: PerpsLeaderboardWindow;
}

const TraderRow = memo(function TraderRow({ rank, trader, window }: TraderRowProps) {
    const { pnl, roi, volume } = trader.performances[window];
    const accountValue = formatPerpsMarketUsd(trader.accountValue);
    const pnlText = formatSignedUsd(pnl);
    const volumeText = formatPerpsMarketUsd(volume);
    return (
        <tr className="relative h-12 border-b border-line text-sm hover:bg-lightBg">
            <td className="pl-4 pr-1 text-second">{rank}</td>
            <td className="truncate pr-3">
                {/* The link covers the row, so the whole row opens the trader's wallet profile. */}
                <Link
                    href={getProfileUrl(
                        { source: Source.Wallet, profileId: trader.address },
                        WalletProfileCategory.Perps,
                    )}
                    title={trader.address}
                    className="font-bold outline-none after:absolute after:inset-0 focus-visible:underline"
                >
                    {trader.displayName ?? formatAddressEthereum(trader.address, 4)}
                </Link>
            </td>
            <td title={accountValue.exact}>{accountValue.display}</td>
            <td className={resolveSignClassName(pnl)} title={pnlText.exact}>
                {pnlText.display}
            </td>
            <td className={resolveSignClassName(roi)}>{formatPerpsPercent(roi * 100, { signed: true })}</td>
            <td title={volumeText.exact}>{volumeText.display}</td>
        </tr>
    );
});

/**
 * The Top Traders tab: Hyperliquid's leaderboard, cut to the top 100 of the chosen
 * window and ranking by `api/perps/leaderboard`. Needs no account, so it renders
 * signed out too. A row opens the trader's wallet profile.
 */
export const PerpsTopTraders = memo(function PerpsTopTraders() {
    const [window, setWindow] = useState<PerpsLeaderboardWindow>('week');
    const [sort, setSort] = useState<PerpsLeaderboardSort>('pnl');
    const { data, isPending, isError } = useQuery({
        queryKey: ['perps', 'leaderboard'],
        queryFn: fetchPerpsLeaderboard,
        staleTime: PERPS_LEADERBOARD_STALE_MS,
    });
    const windows: Array<{ value: PerpsLeaderboardWindow; label: string }> = [
        { value: 'day', label: t`24h` },
        { value: 'week', label: t`7d` },
        { value: 'month', label: t`30d` },
        { value: 'allTime', label: t`All time` },
    ];

    return (
        <div>
            <div className="flex items-center justify-between gap-3 px-4 py-2">
                <Tabs<PerpsLeaderboardWindow> value={window} onChange={setWindow} variant="filled">
                    {windows.map(({ value, label }) => (
                        <Tab key={value} value={value}>
                            {label}
                        </Tab>
                    ))}
                </Tabs>
                {sort === 'roi' ? (
                    <span className="shrink-0 text-xs text-second">
                        <Trans>Accounts over $100K</Trans>
                    </span>
                ) : null}
            </div>
            {isError ? (
                <NoResultsFallback
                    size="sm"
                    fill
                    className="h-[120px]"
                    message={
                        <span role="alert">
                            <Trans>Top traders are unavailable right now.</Trans>
                        </span>
                    }
                />
            ) : (
                <div className={cn(styles.accountTable, styles.hideVerticalScrollbar, 'relative overflow-auto')}>
                    <table className="w-full min-w-[640px] table-fixed text-left text-small">
                        <thead className="sticky top-0 z-20 h-[41px] border-y border-line bg-primaryBottom text-second">
                            <tr>
                                <th className="w-[8%] pl-4 pr-1 font-normal">#</th>
                                <th className="w-[26%] font-normal">
                                    <Trans>Trader</Trans>
                                </th>
                                <th className="w-[17%] font-normal">
                                    <Trans>Account Value</Trans>
                                </th>
                                <SortHeader sort="pnl" active={sort} className="w-[17%]" onSort={setSort}>
                                    <Trans>PnL</Trans>
                                </SortHeader>
                                <SortHeader sort="roi" active={sort} className="w-[15%]" onSort={setSort}>
                                    <Trans>ROI</Trans>
                                </SortHeader>
                                <SortHeader sort="volume" active={sort} className="w-[17%]" onSort={setSort}>
                                    <Trans>Volume</Trans>
                                </SortHeader>
                            </tr>
                        </thead>
                        <tbody>
                            {isPending
                                ? SKELETON_KEYS.map((key) => (
                                      <tr key={key} className="h-12 border-b border-line">
                                          <td colSpan={6} className="px-4">
                                              <Skeleton className="h-5 w-full" />
                                          </td>
                                      </tr>
                                  ))
                                : data.rankings[window][sort].map((index, position) => (
                                      <TraderRow
                                          key={data.traders[index].address}
                                          rank={position + 1}
                                          trader={data.traders[index]}
                                          window={window}
                                      />
                                  ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
});
