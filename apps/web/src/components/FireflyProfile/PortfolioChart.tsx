'use client';

import { memo, useId, useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts';

import type { WalletPortfolioPoint } from '#/providers/types/Firefly.js';

const Y_DOMAIN = ['auto', 'auto'];

export const PortfolioChart = memo(function PortfolioChart({
    points,
    positive,
}: {
    points: WalletPortfolioPoint[];
    positive: boolean;
}) {
    const gradientId = useId();
    const data = useMemo(() => points.map((point) => ({ ...point, value: Number(point.value) })), [points]);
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
                    <Area
                        type="monotone"
                        dataKey="value"
                        stroke={color}
                        strokeWidth={2}
                        fill={`url(#${gradientId})`}
                        dot={false}
                        isAnimationActive={false}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
});
