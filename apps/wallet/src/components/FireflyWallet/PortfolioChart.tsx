import { ChevronUpIcon } from '@dimensiondev/icons/ChevronUpIcon';
import { LoaderIcon } from '@dimensiondev/icons/LoaderIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { useQuery } from '@tanstack/react-query';
import { type CSSProperties, memo, useId, useMemo, useState } from 'react';

import {
    PORTFOLIO_RANGES,
    type PortfolioAccountType,
    type PortfolioRange,
    type WalletPortfolioPoint,
} from '#/providers/types/Firefly.js';
import { getWalletPortfolioChartQueryOptions } from '#/queries/firefly/getWalletPortfolioChartQueryOptions.js';
import { getWalletPortfolioSummaryQueryOptions } from '#/queries/firefly/getWalletPortfolioSummaryQueryOptions.js';

interface Point {
    x: number;
    y: number;
    value: number;
}

/** Map a series onto an SVG box, flipping Y so the minimum sits at the bottom. */
function toPoints(series: readonly number[], width: number, height: number, padding: number): Point[] {
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const value of series) {
        if (value < min) min = value;
        if (value > max) max = value;
    }

    const flat = max === min;
    const span = max - min || Math.abs(max) || 1;
    const stepX = series.length > 1 ? (width - padding * 2) / (series.length - 1) : 0;
    return series.map((value, index) => ({
        x: padding + index * stepX,
        // A flat series (single snapshot) renders as a mid-height line, not on the floor.
        y: flat ? height / 2 : padding + (height - padding * 2) * (1 - (value - min) / span),
        value,
    }));
}

/** Linearly resample to a fixed segment count. Ranges carry different point counts
 * (1D=24 … ALL≤60); a shared count keeps the path structure identical across ranges
 * so the CSS `d` transition can morph the line instead of snapping. */
function resampleSeries(series: readonly number[], count: number): number[] {
    if (series.length <= 1) return series.slice();
    const out = new Array<number>(count);
    for (let i = 0; i < count; i += 1) {
        const t = (i / (count - 1)) * (series.length - 1);
        const lo = Math.floor(t);
        const hi = Math.min(lo + 1, series.length - 1);
        out[i] = series[lo] + (series[hi] - series[lo]) * (t - lo);
    }
    return out;
}

function buildPaths(points: readonly Point[], height: number) {
    const line = points
        .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`)
        .join(' ');
    if (!points.length) return { line: '', area: '' };
    const first = points[0];
    const last = points[points.length - 1];
    const area = `${line} L${last.x.toFixed(2)},${height} L${first.x.toFixed(2)},${height} Z`;
    return { line, area };
}

/** The `d` attribute stays as the fallback; browsers without CSS-path support just snap. */
function pathStyle(d: string): CSSProperties {
    return { d: `path('${d}')` } as CSSProperties;
}

const PATH_TRANSITION_CLASS = 'transition-[d] duration-300 ease-out';

/** Sort trend points oldest-first and map them to numbers; empty input maps to null (callers hide the chart). */
export function toTrendSeries(points: readonly WalletPortfolioPoint[] | undefined): readonly number[] | null {
    if (!points?.length) return null;
    return points
        .slice()
        .sort((a, b) => a.timestamp - b.timestamp)
        .map((point) => Number(point.value));
}

export interface PortfolioChartProps {
    /** Wallet address (embedded EVM, or Solana when there is no EVM wallet) the portfolio queries resolve. */
    address?: string;
    /** Which summary bucket / chart account the series renders. */
    accountType: PortfolioAccountType;
    /** Which state to render: the 88×64 sparkline or the full-width expanded chart. */
    variant?: 'mini' | 'expanded';
    onExpand?: () => void;
    onCollapse?: () => void;
    className?: string;
}

/**
 * Hand-rolled SVG portfolio chart (Figma 2344:3122, range pills 2568:21314):
 * collapsed it is a flat sparkline next to the balance; expanded it becomes a
 * 180px area chart with 1D/1W/1M/1Y/ALL segmented pills and a collapse button.
 * No chart library. The sparkline rides the summary request the page already
 * makes; only the expanded state pays for /chart, keyed to the active range
 * pill. While a range fetches, the chart dims with a centered spinner; on
 * arrival the line/area morph to the new data (CSS `d` transition over a
 * fixed segment count).
 */
export const PortfolioChart = memo(function PortfolioChart({
    address,
    accountType,
    variant = 'mini',
    onExpand,
    onCollapse,
    className,
}: PortfolioChartProps) {
    const [range, setRange] = useState<PortfolioRange>('1D');
    const gradientId = useId();

    const { data: bucket } = useQuery(getWalletPortfolioSummaryQueryOptions(address, accountType));
    const { data: chartData, isFetching } = useQuery({
        ...getWalletPortfolioChartQueryOptions(address, accountType, range),
        enabled: variant === 'expanded' && Boolean(address),
    });

    const raw = useMemo(() => {
        if (variant === 'expanded' && chartData) return toTrendSeries(chartData.points);
        // While the expanded 1D chart loads, the summary trend (same 24 points) fills in instantly.
        return toTrendSeries(bucket?.trend_1d);
    }, [variant, chartData, bucket]);

    // A single snapshot still draws as a flat line.
    const resolved = useMemo(() => (raw?.length === 1 ? [raw[0], raw[0]] : raw), [raw]);
    const chart = useMemo(() => {
        if (!resolved?.length) return null;
        if (variant === 'expanded') {
            // 60 segments: the largest backend range is capped at 60 points, so
            // resampling only interpolates — never drops detail.
            return buildPaths(toPoints(resampleSeries(resolved, 60), 335, 180, 6), 180);
        }
        return buildPaths(toPoints(resolved, 88, 64, 4), 64);
    }, [resolved, variant]);

    const pnl = variant === 'expanded' && chartData ? Number(chartData.pnl_amount) : Number(bucket?.pnl_24h ?? 0);
    const isPositive = pnl >= 0;
    const lineClass = isPositive ? 'text-ui-v2-text-success' : 'text-ui-v2-text-accent';

    if (variant === 'mini') {
        if (!chart) return null;
        return (
            <button
                type="button"
                className={classNames('block h-16 w-[88px] shrink-0 cursor-pointer', className)}
                aria-label={t`Expand chart`}
                onClick={onExpand}
            >
                <svg viewBox="0 0 88 64" className="h-16 w-full" preserveAspectRatio="none" role="img">
                    <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" className={lineClass} stopColor="currentColor" stopOpacity={0.32} />
                            <stop offset="100%" className={lineClass} stopColor="currentColor" stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <path d={chart.area} fill={`url(#${gradientId})`} />
                    <path
                        d={chart.line}
                        style={pathStyle(chart.line)}
                        className={classNames(lineClass, PATH_TRANSITION_CLASS)}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        vectorEffect="non-scaling-stroke"
                    />
                </svg>
            </button>
        );
    }

    return (
        <div className={classNames('w-full', className)}>
            <div className="relative">
                <div className={classNames('transition-opacity duration-200', isFetching ? 'opacity-40' : undefined)}>
                    <svg
                        viewBox="0 0 335 180"
                        className="h-[180px] w-full cursor-pointer"
                        preserveAspectRatio="none"
                        role="img"
                        aria-label={t`Portfolio value history`}
                        onClick={onCollapse}
                    >
                        <defs>
                            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" className={lineClass} stopColor="currentColor" stopOpacity={0.32} />
                                <stop offset="100%" className={lineClass} stopColor="currentColor" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        {/* A range with no points leaves the area blank; the pills and collapse button stay usable. */}
                        {chart ? (
                            <>
                                <path
                                    d={chart.area}
                                    style={pathStyle(chart.area)}
                                    className={PATH_TRANSITION_CLASS}
                                    fill={`url(#${gradientId})`}
                                />
                                <path
                                    d={chart.line}
                                    style={pathStyle(chart.line)}
                                    className={classNames(lineClass, PATH_TRANSITION_CLASS)}
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2}
                                    strokeLinejoin="round"
                                    strokeLinecap="round"
                                    vectorEffect="non-scaling-stroke"
                                />
                            </>
                        ) : null}
                    </svg>
                </div>
                {isFetching ? (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <LoaderIcon className="size-6 animate-spin text-ui-v2-text-secondary" />
                    </div>
                ) : null}
            </div>
            <div className="mt-4 flex h-10 items-center justify-between">
                <div className="flex items-center rounded-full bg-ui-v2-surface-elevated p-1">
                    {PORTFOLIO_RANGES.map((option) => (
                        <button
                            key={option}
                            type="button"
                            className={classNames(
                                'rounded-full px-3 py-1.5 text-sm leading-5',
                                option === range
                                    ? 'bg-ui-v2-surface-neutral font-semibold text-ui-v2-text-inverse'
                                    : 'font-medium text-ui-v2-text-secondary',
                            )}
                            onClick={() => setRange(option)}
                        >
                            {option}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    aria-label={t`Collapse chart`}
                    className="flex h-10 items-center justify-center rounded-full bg-ui-v2-surface-elevated px-4 text-ui-v2-text-secondary"
                    onClick={onCollapse}
                >
                    <ChevronUpIcon width={20} height={20} />
                </button>
            </div>
        </div>
    );
});
