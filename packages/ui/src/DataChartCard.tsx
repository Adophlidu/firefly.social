'use client';

import { cn } from '@dimensiondev/utils/cn';
import { memo, useMemo } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    LineChart,
    ResponsiveContainer,
    Tooltip,
    type TooltipProps,
    XAxis,
    YAxis,
} from 'recharts';

import { CardSurface } from '#/CardSurface.js';
import { CLIENT_CARD_SHELL } from '#/ClientCard.js';
import { type DataChartData, formatChartValue } from '#/dataChartData.js';

export type { DataChartData, DataChartKind, DataChartSeries } from '#/dataChartData.js';
export { parseDataChartPayload } from '#/dataChartData.js';

export interface DataChartCardProps {
    data: DataChartData;
    className?: string;
}

/** Series colours in order: brand first, then hues that stay apart in both themes. */
const SERIES_COLORS = [
    'var(--color-firefly-brand)',
    'rgb(var(--color-link))',
    'rgb(var(--color-warn))',
    'rgb(var(--color-success))',
];

const CHART_HEIGHT = 220;
const MARGIN = { top: 8, right: 4, left: 0, bottom: 0 };
const AXIS_TICK = { fill: 'var(--color-second)', fontSize: 11 };

type Row = Record<string, string | number>;

function ChartTooltipContent({ active, payload, label, unit }: TooltipProps<number, string> & { unit?: string }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="border-line bg-lightBg rounded-lg border px-3 py-2 text-xs leading-5 shadow-sm">
            <div className="text-second">{label}</div>
            {payload.map((entry) => (
                <div key={entry.dataKey} className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: entry.color }} />
                    <span className="text-main min-w-0 flex-1 truncate">{entry.name}</span>
                    <span className="text-main font-semibold tabular-nums">
                        {typeof entry.value === 'number' ? formatChartValue(entry.value, unit) : '-'}
                    </span>
                </div>
            ))}
        </div>
    );
}

export const DataChartCard = memo(function DataChartCard({ data, className }: DataChartCardProps) {
    const { kind, labels, series, title, unit } = data;
    // recharts reads one row per x value; series sit under positional keys so any name is safe.
    const rows = useMemo<Row[]>(
        () =>
            labels.map((label, index) => {
                const row: Row = { label };
                series.forEach((item, seriesIndex) => {
                    row[`s${seriesIndex}`] = item.values[index] ?? 0;
                });
                return row;
            }),
        [labels, series],
    );

    const xAxis = (
        <XAxis
            dataKey="label"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={8}
        />
    );
    const yAxis = (
        <YAxis
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(value: number) => formatChartValue(value, unit, true)}
        />
    );
    const grid = <CartesianGrid vertical={false} stroke="var(--color-line)" />;
    const tooltip = (
        <Tooltip
            cursor={kind === 'bar' ? { fill: 'var(--color-line)' } : { stroke: 'var(--color-line)' }}
            content={<ChartTooltipContent unit={unit} />}
        />
    );

    return (
        <CardSurface fullWidth className={cn(CLIENT_CARD_SHELL, 'flex flex-col gap-3', className)}>
            {title || series.length > 1 ? (
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    {title ? <div className="text-main text-base font-semibold leading-6">{title}</div> : <span />}
                    {series.length > 1 ? (
                        <div className="flex flex-wrap gap-x-3 gap-y-1">
                            {series.map((item, index) => (
                                <span key={index} className="text-second flex items-center gap-1.5 text-xs">
                                    <span
                                        className="size-2 rounded-full"
                                        style={{ backgroundColor: SERIES_COLORS[index] }}
                                    />
                                    {item.name}
                                </span>
                            ))}
                        </div>
                    ) : null}
                </div>
            ) : null}
            <div className="w-full min-w-0" style={{ height: CHART_HEIGHT }}>
                <ResponsiveContainer width="100%" height="100%">
                    {kind === 'bar' ? (
                        <BarChart data={rows} margin={MARGIN} barCategoryGap="20%">
                            {grid}
                            {xAxis}
                            {yAxis}
                            {tooltip}
                            {series.map((item, index) => (
                                <Bar
                                    key={index}
                                    dataKey={`s${index}`}
                                    name={item.name}
                                    fill={SERIES_COLORS[index]}
                                    radius={[4, 4, 0, 0]}
                                    maxBarSize={40}
                                    isAnimationActive={false}
                                />
                            ))}
                        </BarChart>
                    ) : (
                        <LineChart data={rows} margin={MARGIN}>
                            {grid}
                            {xAxis}
                            {yAxis}
                            {tooltip}
                            {series.map((item, index) => (
                                <Line
                                    key={index}
                                    dataKey={`s${index}`}
                                    name={item.name}
                                    type="monotone"
                                    stroke={SERIES_COLORS[index]}
                                    strokeWidth={2}
                                    dot={
                                        labels.length <= 12
                                            ? { r: 2.5, strokeWidth: 0, fill: SERIES_COLORS[index] }
                                            : false
                                    }
                                    activeDot={{ r: 4 }}
                                    isAnimationActive={false}
                                />
                            ))}
                        </LineChart>
                    )}
                </ResponsiveContainer>
            </div>
        </CardSurface>
    );
});
