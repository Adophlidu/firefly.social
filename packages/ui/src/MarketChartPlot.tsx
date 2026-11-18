'use client';

import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, useId } from 'react';
import {
    Area,
    Bar,
    CartesianGrid,
    Cell,
    ComposedChart,
    Line,
    ReferenceArea,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import type { CategoricalChartState } from 'recharts/types/chart/types.js';

import {
    formatMarketPercent,
    formatMarketTick,
    formatMarketValue,
    MARKET_TONE_COLORS,
    type MarketChartRow,
    type MarketPanel,
    marketSeriesColor,
} from '#/marketChart.js';

const MARGIN = { top: 10, right: 0, left: 0, bottom: 0 };
const MUTED = 'var(--color-second)';
const LINE_COLOR = 'rgb(var(--color-highlight))';
const UP_COLOR = 'rgb(var(--color-success))';
const DOWN_COLOR = 'rgb(var(--color-danger))';
const Y_TICK = { fontSize: 10, fill: MUTED };
const Y_AXIS_WIDTH = 44;

export interface MarketChartPlotProps {
    rows: readonly MarketChartRow[];
    panel: MarketPanel;
    /** Spread views draw this series on top and dim the rest. */
    highlighted: string | null;
    onHover: (index: number | null) => void;
}

// Keys like `long/short_ratio` or `crypto_fear_&_greed_index` are not safe as recharts path strings.
function valueOf(name: string) {
    return (row: MarketChartRow) => row[name];
}

function axisTicks(rows: readonly MarketChartRow[]) {
    if (rows.length < 3) return rows.map((row) => row.time);
    return [rows[0]!.time, rows[Math.floor((rows.length - 1) / 2)]!.time, rows[rows.length - 1]!.time];
}

interface TimeTickProps {
    x?: number;
    y?: number;
    index?: number;
    visibleTicksCount?: number;
    payload?: { value: number };
    span: number;
    locale: string;
}

/** Pins the first and last labels to the plot edges so they never clip. */
function TimeTick({ x = 0, y = 0, index = 0, visibleTicksCount = 1, payload, span, locale }: TimeTickProps) {
    if (!payload) return null;
    const anchor = index === 0 ? 'start' : index === visibleTicksCount - 1 ? 'end' : 'middle';
    return (
        <text x={x} y={y} textAnchor={anchor} dominantBaseline="hanging" fontSize={10} fill={MUTED}>
            {formatMarketTick(payload.value, span, locale)}
        </text>
    );
}

function priceOverlay(price: string | null) {
    if (!price) return null;
    return [
        <YAxis key="price-axis" yAxisId="price" domain={['auto', 'auto']} hide />,
        <Line
            key="price"
            yAxisId="price"
            type="monotone"
            dataKey={valueOf(price)}
            stroke={MUTED}
            strokeOpacity={0.6}
            strokeWidth={1}
            strokeDasharray="4 3"
            dot={false}
            connectNulls
            isAnimationActive={false}
        />,
    ];
}

function gradient(id: string, color: string) {
    return (
        <defs key="gradient">
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.24} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
        </defs>
    );
}

function viewMarks(panel: MarketPanel, rows: readonly MarketChartRow[], highlighted: string | null, fillId: string) {
    const { view } = panel;
    const marks: ReactNode[] = [];

    switch (view.kind) {
        case 'level':
        case 'share': {
            marks.push(gradient(fillId, LINE_COLOR));
            if (view.kind === 'level' && view.volume) {
                const peak = Math.max(...rows.map((row) => row[view.volume!] ?? 0));
                marks.push(
                    // Keeps volume in the bottom quarter, under the area.
                    <YAxis key="volume-axis" yAxisId="volume" domain={[0, peak * 4 || 1]} hide />,
                    <Bar
                        key="volume"
                        yAxisId="volume"
                        dataKey={valueOf(view.volume)}
                        fill={MUTED}
                        fillOpacity={0.25}
                        isAnimationActive={false}
                    />,
                );
            }
            marks.push(
                <Area
                    key="series"
                    yAxisId="value"
                    type={view.kind === 'level' && view.step ? 'stepAfter' : 'monotone'}
                    dataKey={valueOf(view.series)}
                    stroke={LINE_COLOR}
                    strokeWidth={2}
                    fill={`url(#${fillId})`}
                    connectNulls
                    isAnimationActive={false}
                />,
            );
            break;
        }
        case 'flow': {
            marks.push(
                <ReferenceLine key="zero" yAxisId="value" y={0} stroke={MUTED} strokeOpacity={0.4} />,
                <Bar key="series" yAxisId="value" dataKey={valueOf(view.series)} isAnimationActive={false}>
                    {rows.map((row) => (
                        <Cell key={row.time} fill={(row[view.series] ?? 0) >= 0 ? UP_COLOR : DOWN_COLOR} />
                    ))}
                </Bar>,
            );
            if (view.balance) {
                marks.push(
                    <YAxis key="balance-axis" yAxisId="balance" domain={['auto', 'auto']} hide />,
                    <Line
                        key="balance"
                        yAxisId="balance"
                        type="monotone"
                        dataKey={valueOf(view.balance)}
                        stroke={LINE_COLOR}
                        strokeWidth={1.5}
                        dot={false}
                        connectNulls
                        isAnimationActive={false}
                    />,
                );
            }
            break;
        }
        case 'count': {
            marks.push(
                <Bar
                    key="series"
                    yAxisId="value"
                    dataKey={valueOf(view.series)}
                    fill={LINE_COLOR}
                    fillOpacity={0.3}
                    isAnimationActive={false}
                />,
                <Line
                    key="average"
                    yAxisId="value"
                    type="monotone"
                    dataKey={valueOf(view.average)}
                    stroke={LINE_COLOR}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                />,
            );
            break;
        }
        case 'zones': {
            let floor: number | undefined;
            for (const zone of view.zones) {
                const ceiling = Number.isFinite(zone.below) ? zone.below : undefined;
                marks.push(
                    <ReferenceArea
                        key={`zone-${zone.below}`}
                        yAxisId="value"
                        y1={floor}
                        y2={ceiling}
                        fill={MARKET_TONE_COLORS[zone.tone]}
                        fillOpacity={zone.strong ? 0.12 : 0.06}
                        ifOverflow="hidden"
                    />,
                );
                floor = ceiling;
            }
            marks.push(
                <Line
                    key="series"
                    yAxisId="value"
                    type="monotone"
                    dataKey={valueOf(view.series)}
                    stroke={LINE_COLOR}
                    strokeWidth={2}
                    dot={false}
                    connectNulls
                    isAnimationActive={false}
                />,
            );
            break;
        }
        case 'spread': {
            marks.push(
                <ReferenceLine
                    key="baseline"
                    yAxisId="value"
                    y={view.baseline}
                    stroke={MUTED}
                    strokeOpacity={0.5}
                    strokeDasharray="3 3"
                />,
            );
            // The highlighted line is drawn last so it sits on top.
            const order = [...view.series].sort((a, b) => Number(a === highlighted) - Number(b === highlighted));
            for (const name of order) {
                const dimmed = highlighted !== null && name !== highlighted;
                marks.push(
                    <Line
                        key={name}
                        yAxisId="value"
                        type="monotone"
                        dataKey={valueOf(name)}
                        stroke={marketSeriesColor(name, view.series.indexOf(name))}
                        strokeOpacity={dimmed ? 0.35 : 1}
                        strokeWidth={dimmed ? 1.25 : 2}
                        dot={false}
                        isAnimationActive={false}
                    />,
                );
            }
            break;
        }
        case 'composition': {
            view.series.forEach((name, index) => {
                const color = marketSeriesColor(name, index);
                marks.push(
                    <Area
                        key={name}
                        yAxisId="value"
                        stackId="parts"
                        type="monotone"
                        dataKey={valueOf(name)}
                        stroke={color}
                        strokeWidth={1}
                        fill={color}
                        fillOpacity={0.35}
                        connectNulls
                        isAnimationActive={false}
                    />,
                );
            });
            break;
        }
    }

    marks.push(...(priceOverlay(panel.price) ?? []));
    return marks;
}

function valueDomain(panel: MarketPanel): [number | 'auto', number | 'auto'] {
    const { view } = panel;
    if (view.kind === 'zones' && view.domain) return [view.domain[0], view.domain[1]];
    if (view.kind === 'composition' || view.kind === 'count') return [0, 'auto'];
    return ['auto', 'auto'];
}

export const MarketChartPlot = memo(function MarketChartPlot({
    rows,
    panel,
    highlighted,
    onHover,
}: MarketChartPlotProps) {
    const { i18n } = useLingui();
    const fillId = `market-fill-${useId().replace(/:/g, '')}`;
    const data = rows as MarketChartRow[];
    const span = rows.length > 1 ? rows[rows.length - 1]!.time - rows[0]!.time : 0;
    const percent = panel.view.kind === 'share';

    const handleMove = (state: CategoricalChartState) => {
        onHover(
            state.isTooltipActive && typeof state.activeTooltipIndex === 'number' ? state.activeTooltipIndex : null,
        );
    };

    return (
        <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={MARGIN} onMouseMove={handleMove} onMouseLeave={() => onHover(null)}>
                <CartesianGrid vertical={false} stroke={MUTED} strokeOpacity={0.15} />
                <XAxis
                    dataKey="time"
                    ticks={axisTicks(rows)}
                    interval={0}
                    axisLine={false}
                    tickLine={false}
                    height={22}
                    tick={<TimeTick span={span} locale={i18n.locale} />}
                />
                <YAxis
                    yAxisId="value"
                    orientation="right"
                    width={Y_AXIS_WIDTH}
                    domain={valueDomain(panel)}
                    axisLine={false}
                    tickLine={false}
                    tick={Y_TICK}
                    tickCount={4}
                    tickFormatter={(value: number) =>
                        percent ? formatMarketPercent(value, i18n.locale) : formatMarketValue(value, i18n.locale)
                    }
                />
                <Tooltip
                    cursor={{ stroke: MUTED, strokeDasharray: '3 3' }}
                    isAnimationActive={false}
                    content={() => null}
                />
                {viewMarks(panel, rows, highlighted, fillId)}
            </ComposedChart>
        </ResponsiveContainer>
    );
});
