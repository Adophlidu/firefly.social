'use client';

import dayjs from 'dayjs';
import { memo, type ReactNode, useCallback, useId, useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, type TooltipProps, YAxis } from 'recharts';

import { PortfolioValue } from '#/components/FireflyProfile/PortfolioValue.js';
import type { WalletPortfolioPoint } from '#/providers/types/Firefly.js';

const Y_DOMAIN = ['auto', 'auto'];
const CURSOR = { stroke: 'var(--color-second)', strokeDasharray: '3 3' };

function PortfolioTooltip({
    active,
    payload,
    formatValue,
}: TooltipProps<number, string> & { formatValue?: (value: number) => ReactNode }) {
    const point = payload?.[0];
    if (!active || !point) return null;

    // The API sends unix seconds.
    const timestamp = (point.payload as WalletPortfolioPoint).timestamp;
    return (
        <div className="flex flex-col gap-0.5 rounded-lg bg-lightBottom px-3 py-2 text-xs shadow-popover dark:border dark:border-line dark:bg-darkBottom dark:shadow-none">
            {formatValue && point.value !== undefined ? (
                <span className="font-mono text-sm font-medium text-main">{formatValue(point.value)}</span>
            ) : (
                <PortfolioValue value={point.value} className="text-sm" />
            )}
            <span className="text-second">{dayjs.unix(timestamp).format('MMM D, YYYY h:mm A')}</span>
        </div>
    );
}

export const PortfolioChart = memo(function PortfolioChart({
    points,
    positive,
    formatValue,
}: {
    points: WalletPortfolioPoint[];
    positive: boolean;
    /** How the tooltip shows a value; a dollar amount with cents by default. */
    formatValue?: (value: number) => ReactNode;
}) {
    const gradientId = useId();
    const data = useMemo(() => points.map((point) => ({ ...point, value: Number(point.value) })), [points]);
    const renderTooltip = useCallback(
        (props: TooltipProps<number, string>) => <PortfolioTooltip {...props} formatValue={formatValue} />,
        [formatValue],
    );
    const color = positive ? 'rgb(var(--color-success))' : 'rgb(var(--color-danger))';

    return (
        <div className="h-[184px] w-full">
            <ResponsiveContainer>
                <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                    <defs>
                        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={color} stopOpacity={0.24} />
                            <stop offset="100%" stopColor={color} stopOpacity={0} />
                        </linearGradient>
                    </defs>
                    <YAxis domain={Y_DOMAIN} hide />
                    <Tooltip cursor={CURSOR} content={renderTooltip} isAnimationActive={false} />
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke={color}
                        strokeWidth={2}
                        fill={`url(#${gradientId})`}
                        dot={false}
                        activeDot={{ r: 4, fill: color, stroke: 'white', strokeWidth: 2 }}
                        // Draws the line in from left to right on first render.
                        animationDuration={800}
                        animationEasing="ease-out"
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
});
