import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { ChevronUp } from 'lucide-react';
import { memo, useId, useMemo, useState } from 'react';
import type { Address } from 'viem';

import { PORTFOLIO_RANGES, type PortfolioRange, usePortfolioValueHistory } from '#/hooks/usePortfolioValueHistory.js';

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

export interface PortfolioChartProps {
    /** Account whose value history feeds the chart (Polymarket data-api /value). */
    historyUser?: Address;
    /** Explicit series override, oldest first. When omitted the history query is used. */
    series?: readonly number[] | null;
    /** Which state to render: the 88×64 sparkline or the full-width expanded chart. */
    variant?: 'mini' | 'expanded';
    /** Sign picks the line color (green up / pink down); derived from the series when omitted. */
    pnl?: number;
    onExpand?: () => void;
    onCollapse?: () => void;
    className?: string;
}

/**
 * Hand-rolled SVG portfolio chart (Figma 2344:3122): collapsed it is a flat
 * sparkline next to the balance; expanded it becomes a 180px area chart with
 * 1D/1W/1M/1Y/ALL segmented pills and a collapse button. No chart library.
 */
export const PortfolioChart = memo(function PortfolioChart({
    historyUser,
    series,
    variant = 'mini',
    pnl,
    onExpand,
    onCollapse,
    className,
}: PortfolioChartProps) {
    const [range, setRange] = useState<PortfolioRange>('1D');
    const gradientId = useId();

    const { series: fetched } = usePortfolioValueHistory(variant === 'expanded' ? range : '1D', historyUser);
    const raw = series !== undefined ? series : fetched;

    // A single snapshot still draws as a flat line.
    const resolved = useMemo(() => (raw?.length === 1 ? [raw[0], raw[0]] : raw), [raw]);
    const chart = useMemo(() => {
        if (!resolved?.length) return null;
        if (variant === 'expanded') return buildPaths(toPoints(resolved, 335, 180, 6), 180);
        return buildPaths(toPoints(resolved, 88, 64, 4), 64);
    }, [resolved, variant]);

    if (!chart) return null;

    const isPositive = (pnl ?? (resolved?.[resolved.length - 1] ?? 0) - (resolved?.[0] ?? 0)) >= 0;
    const lineClass = isPositive ? 'text-ui-v2-text-success' : 'text-ui-v2-text-accent';

    if (variant === 'mini') {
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
                        fill="none"
                        className={lineClass}
                        stroke="currentColor"
                        strokeWidth={1.5}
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
                <path d={chart.area} fill={`url(#${gradientId})`} />
                <path
                    d={chart.line}
                    fill="none"
                    className={lineClass}
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                />
            </svg>
            <div className="mt-4 flex h-10 items-center justify-between">
                <div className="flex items-center rounded-full bg-ui-v2-surface-elevated p-1">
                    {PORTFOLIO_RANGES.map((option) => (
                        <button
                            key={option}
                            type="button"
                            className={classNames(
                                'rounded-full px-4 py-1.5 text-sm font-medium leading-5',
                                option === range
                                    ? 'bg-ui-v2-surface-neutral text-ui-v2-text-inverse'
                                    : 'text-ui-v2-text-secondary',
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
                    className="flex h-10 items-center justify-center rounded-full bg-ui-v2-surface-elevated px-4 text-ui-v2-text-primary"
                    onClick={onCollapse}
                >
                    <ChevronUp size={20} />
                </button>
            </div>
        </div>
    );
});
