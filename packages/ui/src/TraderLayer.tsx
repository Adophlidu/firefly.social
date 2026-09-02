'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { classNames } from '@dimensiondev/utils/classNames';
import { sortBy } from 'lodash-es';
import { createContext, type CSSProperties, useContext, useLayoutEffect, useMemo, useRef } from 'react';

import type { PriceRecord, TradeRecord } from '#/priceChartSeries.js';
import { PRICE_CHART_AVATAR_RADIUS, PRICE_CHART_SAFE_PADDING } from '#/SimplePriceChart.js';
import { TraderAvatar } from '#/TraderAvatar.js';

export interface TooltipState {
    x: number;
    y: number;
    trade?: TradeRecord;
}

export interface TraderLayerOptions {
    tradeRecords?: TradeRecord[];
    activeTradeDate?: number;
    activeTradeHash?: string | null;
    onAvatarHover?: (trade: TradeRecord) => void;
    onAvatarLeave?: () => void;
    onDotUpdate?: (x: number, y: number, date: number, trades: TradeRecord[]) => void;
    onDotClick?: (tradeHash: string) => void;
    onDotMapUpdate?: (dotMap: Record<string, TooltipState>) => void;
}

export const TraderLayerContext = createContext<TraderLayerOptions>({
    tradeRecords: EMPTY_LIST,
});

TraderLayerContext.displayName = 'TraderLayerContext';

const AvatarSize = 2 * PRICE_CHART_AVATAR_RADIUS;

interface TraderLayerChartProps {
    data?: PriceRecord[];
    xAxisMap?: Record<string, { scale?: (value: unknown) => number; width?: number }>;
    yAxisMap?: Record<string, { scale?: (value: unknown) => number }>;
}

export function TraderLayer(props: TraderLayerChartProps) {
    const {
        tradeRecords = EMPTY_LIST,
        activeTradeDate,
        activeTradeHash,
        onAvatarHover,
        onAvatarLeave,
        onDotClick,
        onDotMapUpdate,
    } = useContext(TraderLayerContext);

    const { xAxisMap, yAxisMap, data = EMPTY_LIST } = props;

    const xAxis = xAxisMap?.[Object.keys(xAxisMap)[0] ?? ''];
    const yAxis = yAxisMap?.[Object.keys(yAxisMap)[0] ?? ''];

    const xScaleRef = useRef<(value: unknown) => number>(xAxis?.scale ?? (() => 0));
    const yScaleRef = useRef<(value: unknown) => number>(yAxis?.scale ?? (() => 0));
    xScaleRef.current = xAxis?.scale ?? xScaleRef.current;
    yScaleRef.current = yAxis?.scale ?? yScaleRef.current;

    const activeTrade = activeTradeHash ? tradeRecords.find((item) => item.hash === activeTradeHash) : null;
    const sortedRecords = useMemo(() => {
        return sortBy(
            tradeRecords,
            (item) => item.date === activeTradeDate,
            (item) => (item === activeTrade ? 1 : 0),
        );
    }, [activeTrade, activeTradeDate, tradeRecords]);

    useLayoutEffect(() => {
        const map: Record<string, TooltipState> = {};
        sortedRecords.forEach((record) => {
            const index = data.findIndex((item) => item.date === record.date);
            if (index === -1) return;

            const x = xScaleRef.current(index);
            const y = yScaleRef.current(data[index]?.value);
            map[String(record.date)] = { x, y };
        });
        onDotMapUpdate?.(map);
    }, [onDotMapUpdate, sortedRecords, data]);

    return (
        <g>
            <svg width={AvatarSize} height={AvatarSize} viewBox={`0 0 ${AvatarSize} ${AvatarSize}`}>
                <defs>
                    {sortedRecords.map((record) => {
                        return (
                            <pattern
                                key={record.hash}
                                id={`avatar-${record.hash}`}
                                patternUnits="objectBoundingBox"
                                height={AvatarSize}
                                width={AvatarSize}
                            >
                                <TraderAvatar
                                    x="0"
                                    y="0"
                                    width={AvatarSize}
                                    height={AvatarSize}
                                    href={record.user.avatar}
                                />
                            </pattern>
                        );
                    })}
                </defs>
            </svg>
            {sortedRecords.map((record) => {
                const offset = tradeRecords.findIndex((item) => item === record);
                const index = data.findIndex((item) => item.date === record.date);
                if (index === -1) return null;

                const cx = xScaleRef.current(index);
                const cy = yScaleRef.current(data[index]?.value);
                const axisWidth = xAxis?.width ?? 0;
                const reachedLeftEdge = cx < PRICE_CHART_SAFE_PADDING;
                const reachedRightEdge = cx > axisWidth - PRICE_CHART_SAFE_PADDING;
                const pinned = activeTrade === record || activeTradeDate === record.date;
                return (
                    <g
                        key={offset}
                        className={classNames(
                            'cursor-pointer transition-all duration-300 ease-in-out hover:scale-[1.4]',
                            pinned ? 'scale-[1.4]' : null,
                        )}
                        style={
                            {
                                transformOrigin: `${cx}px ${cy}px`,
                                '--tw-translate-x': reachedLeftEdge
                                    ? `${PRICE_CHART_SAFE_PADDING - cx}px`
                                    : reachedRightEdge
                                      ? `-${cx - axisWidth + PRICE_CHART_SAFE_PADDING}px`
                                      : undefined,
                            } as CSSProperties
                        }
                        onMouseEnter={() => {
                            onAvatarHover?.(record);
                        }}
                        onMouseLeave={() => {
                            onAvatarLeave?.();
                        }}
                        onClick={() => {
                            onDotClick?.(record.hash);
                        }}
                    >
                        <circle
                            cx={cx}
                            cy={cy}
                            r={PRICE_CHART_AVATAR_RADIUS - 1}
                            stroke={record.type === 'buy' ? 'rgb(var(--color-success))' : 'rgb(var(--color-danger))'}
                            strokeWidth={2}
                            fill={`url(#avatar-${record.hash})`}
                        />
                    </g>
                );
            })}
        </g>
    );
}
