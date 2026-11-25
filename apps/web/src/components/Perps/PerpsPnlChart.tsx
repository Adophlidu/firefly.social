'use client';

import type { PerpsAddress } from '@dimensiondev/perps-react';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { cn } from '@dimensiondev/utils/cn';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, useMemo, useState } from 'react';

import { PortfolioChart } from '#/components/FireflyProfile/PortfolioChart.js';
import { useReadonlyPerpsClient } from '#/components/Perps/hooks/usePerpsOpenPositions.js';
import { formatPerpsMarketUsd, formatPerpsPnlUsd } from '#/components/Perps/perpsNumberPresentation.js';
import { STALE_TIMES } from '#/constants/query.js';
import type { PerpsLeaderboardWindow } from '#/helpers/perps/buildPerpsLeaderboard.js';
import { type PerpsPortfolioMetric, selectPerpsPortfolioSeries } from '#/helpers/perps/selectPerpsPortfolioSeries.js';

function formatPnl(value: number) {
    return formatPerpsPnlUsd(value).display;
}

function formatValue(value: number) {
    return formatPerpsMarketUsd(value).display;
}

/** The perps PnL or account value of an address over a window, from Hyperliquid's `portfolio` history. */
export const PerpsPnlChart = memo(function PerpsPnlChart({ address }: { address: string }) {
    const client = useReadonlyPerpsClient();
    const [metric, setMetric] = useState<PerpsPortfolioMetric>('pnl');
    const [window, setWindow] = useState<PerpsLeaderboardWindow>('month');
    const { data, isLoading } = useQuery({
        queryKey: ['perps', 'profile-portfolio', address.toLowerCase()],
        queryFn: ({ signal }) => client.info.portfolio({ user: address as PerpsAddress }, signal),
        staleTime: STALE_TIMES.MINUTE_1,
    });
    const series = useMemo(() => selectPerpsPortfolioSeries(data, window, metric), [data, window, metric]);

    const windows: Array<{ value: PerpsLeaderboardWindow; label: string }> = [
        { value: 'day', label: t`24h` },
        { value: 'week', label: t`7d` },
        { value: 'month', label: t`30d` },
        { value: 'allTime', label: t`All time` },
    ];
    const positive = (series?.change ?? 0) >= 0;
    const headline =
        metric === 'pnl' ? formatPerpsPnlUsd(series?.change ?? 0) : formatPerpsMarketUsd(series?.latest ?? 0);

    return (
        <section className="flex flex-col gap-3 rounded-2xl bg-bg p-3 md:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <Tabs<PerpsPortfolioMetric> value={metric} onChange={setMetric} variant="filled">
                    <Tab value="pnl">
                        <Trans>PnL</Trans>
                    </Tab>
                    <Tab value="accountValue">
                        <Trans>Account Value</Trans>
                    </Tab>
                </Tabs>
                <Tabs<PerpsLeaderboardWindow> value={window} onChange={setWindow} variant="filled">
                    {windows.map(({ value, label }) => (
                        <Tab key={value} value={value}>
                            {label}
                        </Tab>
                    ))}
                </Tabs>
            </div>
            {isLoading ? (
                <Skeleton className="h-[216px] w-full rounded-xl" />
            ) : series ? (
                <>
                    <span
                        className={cn(
                            'px-1 text-xl font-bold tabular-nums leading-7',
                            metric === 'pnl' ? (positive ? 'text-success' : 'text-fail') : 'text-main',
                        )}
                        title={headline.exact}
                    >
                        {headline.display}
                    </span>
                    <PortfolioChart
                        points={series.points}
                        positive={positive}
                        formatValue={metric === 'pnl' ? formatPnl : formatValue}
                    />
                </>
            ) : (
                <NoResultsFallback
                    size="sm"
                    fill
                    className="h-[216px]"
                    message={<Trans>No history in this period</Trans>}
                />
            )}
        </section>
    );
});
