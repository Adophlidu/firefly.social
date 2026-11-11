'use client';

import { useLingui } from '@lingui/react/macro';
import { memo } from 'react';
import {
    Bar,
    Cell,
    ComposedChart,
    Line,
    ResponsiveContainer,
    Tooltip,
    type TooltipProps,
    XAxis,
    YAxis,
} from 'recharts';

import {
    formatMarketTime,
    formatMarketValue,
    isFlowSeries,
    type MarketChartRow,
    marketSeriesLabel,
} from '#/marketChart.js';

const MARGIN = { top: 8, right: 0, left: 0, bottom: 0 };
const AXIS_TICK = { fontSize: 11, fill: 'var(--color-second)' };
const LINE_COLOR = 'rgb(var(--color-highlight))';
const PRICE_COLOR = 'var(--color-second)';
const UP_COLOR = 'rgb(var(--color-success))';
const DOWN_COLOR = 'rgb(var(--color-danger))';

export interface MarketChartPlotProps {
    rows: readonly MarketChartRow[];
    series: string;
    /** Price overlay on its own hidden axis. */
    price: string | null;
    intraday: boolean;
}

// Keys like `long/short_ratio` or `crypto_fear_&_greed_index` are not safe as recharts path strings.
function valueOf(name: string) {
    return (row: MarketChartRow) => row[name];
}

function PlotTooltip({
    active,
    payload,
    series,
    price,
    intraday,
}: TooltipProps<number, string> & Omit<MarketChartPlotProps, 'rows'>) {
    const { i18n } = useLingui();
    const row = payload?.[0]?.payload as MarketChartRow | undefined;
    if (!active || !row) return null;
    const value = row[series];
    const priceValue = price ? row[price] : undefined;

    return (
        <div className="border-line bg-primaryBottom rounded-lg border px-2.5 py-1.5 text-xs shadow-sm">
            <div className="text-second">{formatMarketTime(row.time, intraday, i18n.locale)}</div>
            <div className="text-main font-medium">
                {marketSeriesLabel(series)}: {value === undefined ? '–' : formatMarketValue(value, i18n.locale)}
            </div>
            {price && priceValue !== undefined ? (
                <div className="text-second">
                    {marketSeriesLabel(price)}: {formatMarketValue(priceValue, i18n.locale)}
                </div>
            ) : null}
        </div>
    );
}

export const MarketChartPlot = memo(function MarketChartPlot({ rows, series, price, intraday }: MarketChartPlotProps) {
    const { i18n } = useLingui();
    const data = rows as MarketChartRow[];

    return (
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={MARGIN}>
                <XAxis dataKey="time" hide />
                <YAxis
                    yAxisId="value"
                    width={52}
                    domain={['auto', 'auto']}
                    axisLine={false}
                    tickLine={false}
                    tick={AXIS_TICK}
                    tickCount={4}
                    tickFormatter={(value: number) => formatMarketValue(value, i18n.locale)}
                />
                {price ? <YAxis yAxisId="price" orientation="right" domain={['auto', 'auto']} hide /> : null}
                <Tooltip
                    cursor={{ stroke: PRICE_COLOR, strokeDasharray: '3 3' }}
                    isAnimationActive={false}
                    content={<PlotTooltip series={series} price={price} intraday={intraday} />}
                />
                {isFlowSeries(series) ? (
                    <Bar yAxisId="value" dataKey={valueOf(series)} isAnimationActive={false}>
                        {data.map((row) => (
                            <Cell key={row.time} fill={(row[series] ?? 0) >= 0 ? UP_COLOR : DOWN_COLOR} />
                        ))}
                    </Bar>
                ) : (
                    <Line
                        yAxisId="value"
                        type="monotone"
                        dataKey={valueOf(series)}
                        stroke={LINE_COLOR}
                        strokeWidth={2}
                        dot={false}
                        isAnimationActive={false}
                    />
                )}
                {price ? (
                    <Line
                        yAxisId="price"
                        type="monotone"
                        dataKey={valueOf(price)}
                        stroke={PRICE_COLOR}
                        strokeWidth={1}
                        strokeDasharray="4 3"
                        dot={false}
                        connectNulls
                        isAnimationActive={false}
                    />
                ) : null}
            </ComposedChart>
        </ResponsiveContainer>
    );
});
