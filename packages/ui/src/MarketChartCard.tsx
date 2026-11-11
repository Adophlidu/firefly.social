'use client';

import { CardSurface } from '@dimensiondev/ui/CardSurface';
import { Tab, Tabs } from '@dimensiondev/ui/Tabs';
import { Trans, useLingui } from '@lingui/react/macro';
import { lazy, memo, Suspense, useState } from 'react';

import {
    formatMarketTime,
    formatMarketValue,
    type MarketChart,
    marketChartTitle,
    marketSeriesLabel,
    priceSeries,
    primarySeries,
} from '#/marketChart.js';

const LazyMarketChartPlot = lazy(() =>
    import('#/MarketChartPlot.js').then((module) => ({ default: module.MarketChartPlot })),
);

/** Latest row that carries the series; a row omits a series it has no value for. */
function latestValue(chart: MarketChart, series: string) {
    for (let index = chart.rows.length - 1; index >= 0; index -= 1) {
        const value = chart.rows[index]![series];
        if (value !== undefined) return { value, time: chart.rows[index]!.time };
    }

    return null;
}

/** One market-wide time series the agent read with `market_data`, drawn from the tool result. */
export const MarketChartCard = memo(function MarketChartCard({ chart }: { chart: MarketChart }) {
    const { i18n } = useLingui();
    const options = primarySeries(chart);
    const price = priceSeries(chart);
    const [selected, setSelected] = useState(options[0]!);
    const series = options.includes(selected) ? selected : options[0]!;
    const latest = latestValue(chart, series);
    const first = chart.rows[0]!;
    const last = chart.rows[chart.rows.length - 1]!;

    return (
        <CardSurface fullWidth className="max-w-xl">
            <div className="flex flex-col gap-3 p-4">
                <div className="min-w-0">
                    <div className="text-main truncate text-base font-bold">{marketChartTitle(chart.chart)}</div>
                    {chart.about ? <div className="text-second line-clamp-2 text-xs">{chart.about}</div> : null}
                </div>
                {options.length > 1 ? (
                    <Tabs value={series} onChange={setSelected} variant="subtle">
                        {options.map((name) => (
                            <Tab key={name} value={name}>
                                {marketSeriesLabel(name)}
                            </Tab>
                        ))}
                    </Tabs>
                ) : null}
                {latest ? (
                    <div className="flex items-baseline gap-2">
                        <span className="text-main text-xl font-bold tabular-nums">
                            {formatMarketValue(latest.value, i18n.locale)}
                        </span>
                        <span className="text-second truncate text-xs">
                            {options.length > 1 ? null : `${marketSeriesLabel(series)} · `}
                            {formatMarketTime(latest.time, chart.intraday, i18n.locale)}
                        </span>
                    </div>
                ) : null}
                <div className="h-44 w-full">
                    <Suspense fallback={<div className="bg-bg size-full animate-pulse rounded-lg" />}>
                        <LazyMarketChartPlot
                            rows={chart.rows}
                            series={series}
                            price={price}
                            intraday={chart.intraday}
                        />
                    </Suspense>
                </div>
                <div className="text-second flex items-center justify-between gap-3 text-xs">
                    <span className="truncate">
                        {formatMarketTime(first.time, chart.intraday, i18n.locale)} –{' '}
                        {formatMarketTime(last.time, chart.intraday, i18n.locale)}
                    </span>
                    {price ? (
                        <span className="flex shrink-0 items-center gap-1.5">
                            <span className="w-3 border-t border-dashed border-current" />
                            {marketSeriesLabel(price)}
                        </span>
                    ) : null}
                </div>
                {chart.stale ? (
                    <div className="text-warn text-xs">
                        <Trans>This data could not be refreshed and may be out of date.</Trans>
                    </div>
                ) : null}
            </div>
        </CardSurface>
    );
});
