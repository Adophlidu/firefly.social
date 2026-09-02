'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { type HTMLAttributes, memo } from 'react';
import { Area, AreaChart, Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';

import { isPriceSeriesUp, type PriceRecord } from '#/priceChartSeries.js';

const Y_AXIS_DOMAIN = ['auto', 'auto'];
const CHART_MARGIN = { top: 4, right: 0, left: 0, bottom: 0 };

export interface SimplePriceChartProps extends HTMLAttributes<HTMLDivElement> {
    records: PriceRecord[];
    variant?: 'line' | 'area';
    onHover?: (record: PriceRecord | undefined) => void;
}

function strokeColor(isUp: boolean | undefined) {
    return isUp === false ? 'rgb(var(--color-danger))' : 'rgb(var(--color-success))';
}

function fillColor(isUp: boolean | undefined) {
    return isUp === false ? 'rgb(var(--color-danger) / 0.1)' : 'rgb(var(--color-success) / 0.1)';
}

export const SimplePriceChart = memo(function SimplePriceChart({
    records,
    variant = 'area',
    onHover,
    className,
    ...rest
}: SimplePriceChartProps) {
    const isUp = isPriceSeriesUp(records);
    const stroke = strokeColor(isUp);
    const fill = fillColor(isUp);
    const handleMove = onHover
        ? (event: { activePayload?: Array<{ payload?: PriceRecord }> }) => {
              const record = event.activePayload?.[0]?.payload;
              if (record) onHover(record);
          }
        : undefined;

    return (
        <div {...rest} className={classNames('relative overflow-visible', className)}>
            <ResponsiveContainer width="100%" height="100%">
                {variant === 'line' ? (
                    <LineChart
                        data={records}
                        margin={CHART_MARGIN}
                        onMouseMove={handleMove}
                        onMouseLeave={() => onHover?.(undefined)}
                    >
                        <Line
                            type="monotone"
                            dataKey="value"
                            stroke={stroke}
                            strokeWidth={2}
                            dot={false}
                            animationDuration={100}
                        />
                        <YAxis domain={Y_AXIS_DOMAIN} hide />
                    </LineChart>
                ) : (
                    <AreaChart
                        data={records}
                        margin={CHART_MARGIN}
                        onMouseMove={handleMove}
                        onMouseLeave={() => onHover?.(undefined)}
                    >
                        {onHover ? <Tooltip cursor={{ strokeDasharray: '3 3' }} content={() => null} /> : null}
                        <YAxis domain={Y_AXIS_DOMAIN} hide />
                        <Area
                            type="monotone"
                            dataKey="value"
                            baseValue="dataMin"
                            stroke={stroke}
                            strokeWidth={2}
                            fill={fill}
                            name="Price"
                            activeDot={false}
                            animationDuration={100}
                        />
                    </AreaChart>
                )}
            </ResponsiveContainer>
        </div>
    );
});
