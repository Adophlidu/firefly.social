'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { type HTMLAttributes, memo, type ReactNode } from 'react';
import { Area, AreaChart, Line, LineChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import type { AxisDomain } from 'recharts/types/util/types.js';

import { isPriceSeriesUp, type PriceRecord } from '#/priceChartSeries.js';

/** Token detail `/token/dex|cex` chart geometry. */
export const PRICE_CHART_HEIGHT = 175;
export const PRICE_CHART_SAFE_PADDING = 16;
export const PRICE_CHART_AVATAR_RADIUS = 11;

const Y_AXIS_AUTO = ['auto', 'auto'];
const AREA_MARGIN = { top: 0, right: 0, left: 0, bottom: 0 };
const LINE_MARGIN = { top: 4, right: 0, left: 0, bottom: 0 };

const YAxisDomain: AxisDomain = ([dataMin, dataMax]) => {
    const padding = (dataMax - dataMin) * (PRICE_CHART_SAFE_PADDING / PRICE_CHART_HEIGHT);
    return [dataMin - padding, dataMax + padding];
};

export interface SimplePriceChartProps extends HTMLAttributes<HTMLDivElement> {
    records: PriceRecord[];
    variant?: 'line' | 'area';
    onHover?: (record: PriceRecord | undefined) => void;
    onPointClick?: (record: PriceRecord) => void;
    onResize?: (width: number, height: number) => void;
    children?: ReactNode;
}

function strokeColor(isUp: boolean | undefined) {
    return isUp ? 'rgb(var(--color-success))' : 'rgb(var(--color-danger))';
}

function fillColor(isUp: boolean | undefined) {
    return isUp ? 'rgb(var(--color-success)/0.1)' : 'rgb(var(--color-danger)/0.1)';
}

export const SimplePriceChart = memo(function SimplePriceChart({
    records,
    variant = 'area',
    onHover,
    onPointClick,
    onResize,
    children,
    className,
    ...rest
}: SimplePriceChartProps) {
    const isUp = isPriceSeriesUp(records);
    const stroke = strokeColor(isUp);
    const fill = fillColor(isUp);
    const handleMove = (event: { activePayload?: Array<{ payload?: PriceRecord }> }) => {
        const record = event.activePayload?.[0]?.payload;
        if (record) onHover?.(record);
    };
    const handleClick = onPointClick
        ? (event: { activePayload?: Array<{ payload?: PriceRecord }> }) => {
              const record = event.activePayload?.[0]?.payload;
              if (record) onPointClick(record);
          }
        : undefined;

    return (
        <div {...rest} className={classNames('relative overflow-visible', className)}>
            <ResponsiveContainer width="100%" height="100%" onResize={onResize}>
                {variant === 'line' ? (
                    <LineChart
                        data={records}
                        margin={LINE_MARGIN}
                        onMouseMove={onHover ? handleMove : undefined}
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
                        <YAxis domain={Y_AXIS_AUTO} hide />
                    </LineChart>
                ) : (
                    <AreaChart
                        data={records}
                        margin={AREA_MARGIN}
                        onMouseMove={onHover || onPointClick ? handleMove : undefined}
                        onClick={handleClick}
                        onMouseLeave={() => onHover?.(undefined)}
                    >
                        <Tooltip cursor={{ strokeDasharray: '3 3' }} content={() => null} />
                        <YAxis domain={YAxisDomain} hide />
                        <Area
                            type="monotone"
                            dataKey="value"
                            baseValue="dataMin"
                            stroke={stroke}
                            strokeWidth={2}
                            fill={fill}
                            name="Price"
                            activeDot={false}
                        />
                        {children}
                    </AreaChart>
                )}
            </ResponsiveContainer>
        </div>
    );
});
