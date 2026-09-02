'use client';

import { EMPTY_LIST } from '@dimensiondev/constants';
import { useThrottledCallback } from '@dimensiondev/hooks/useThrottledCallback';
import { classNames } from '@dimensiondev/utils/classNames';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { type CSSProperties, type HTMLAttributes, memo, type Ref, useMemo, useState } from 'react';
import { Customized } from 'recharts';

import type { PriceRecord, TradeRecord } from '#/priceChartSeries.js';
import { PRICE_CHART_SAFE_PADDING, SimplePriceChart } from '#/SimplePriceChart.js';
import { type TooltipState, TraderLayer, TraderLayerContext, type TraderLayerOptions } from '#/TraderLayer.js';

interface TradeTooltipProps extends HTMLAttributes<HTMLDivElement> {
    ref?: Ref<HTMLDivElement>;
    x: number;
    y: number;
    trade: TradeRecord | null;
}

function TradeTooltip({ x: _x, y: _y, trade, className, ...rest }: TradeTooltipProps) {
    if (!trade) return null;

    const value = removeTrailingZeros(trade.uiAmount || trade.amount);
    return (
        <div
            className={classNames(
                'h-[18px] rounded-[12px] px-2 font-mono text-sm leading-[18px] font-bold text-white',
                className,
            )}
            {...rest}
        >
            {`${trade.type === 'buy' ? '+' : '-'}${value}`}
        </div>
    );
}

export interface PriceChartProps extends HTMLAttributes<HTMLDivElement> {
    records: PriceRecord[];
    tradeRecords?: TradeRecord[];
    activeTradeHash?: string | null;
    onHover?: (record: PriceRecord | undefined) => void;
    onDotClick?: TraderLayerOptions['onDotClick'];
    onPointClick?: (record: PriceRecord) => void;
}

export const PriceChart = memo(function PriceChart({
    records,
    tradeRecords = EMPTY_LIST,
    activeTradeHash,
    onHover,
    onDotClick,
    onPointClick,
    className,
    ...props
}: PriceChartProps) {
    const [activeRecord, setActiveRecord] = useState<PriceRecord>();
    const [hoveringTrade, setHoveringTrade] = useState<TradeRecord>();
    const [dotMap, setDotMap] = useState<Record<string, TooltipState>>({});

    const activeDate = hoveringTrade?.date ?? activeRecord?.date;
    const tooltipState = useMemo(() => {
        const activeTrade = activeTradeHash ? tradeRecords.find((item) => item.hash === activeTradeHash) : null;
        const trade = activeDate ? tradeRecords.find((item) => item.date === activeDate) || activeTrade : activeTrade;

        if (!trade?.date) return;
        const dateMatchedState = dotMap[String(trade.date)];
        if (!dateMatchedState) return;

        const activeTradeState = activeTrade ? dotMap[String(activeTrade.date)] : null;
        if (activeTradeState?.x === dateMatchedState.x) return { ...activeTradeState, trade: activeTrade! };

        return {
            ...dateMatchedState,
            trade,
        };
    }, [activeDate, activeTradeHash, dotMap, tradeRecords]);

    const traderLayerValue: TraderLayerOptions = useMemo(() => {
        return {
            tradeRecords,
            activeTradeDate: activeDate,
            activeTradeHash,
            onAvatarHover: setHoveringTrade,
            onAvatarLeave: () => {
                setHoveringTrade(undefined);
            },
            onDotClick,
            onDotMapUpdate: setDotMap,
        };
    }, [tradeRecords, activeDate, activeTradeHash, onDotClick]);

    const [tooltipWidth, setTooltipWidth] = useState(100);
    const [containerWidth, setContainerWidth] = useState(560);
    const isOverflow = tooltipState ? tooltipState.x + 20 + tooltipWidth > containerWidth : false;

    const throttledSetContainerWidth = useThrottledCallback(setContainerWidth);

    const tooltipStyle: CSSProperties | undefined = tooltipState
        ? {
              left: `${isOverflow ? Math.min(tooltipState.x, containerWidth - PRICE_CHART_SAFE_PADDING) - 20 - tooltipWidth : Math.max(tooltipState.x, PRICE_CHART_SAFE_PADDING) + 20}px`,
              top: `${tooltipState.y - 10}px`,
              backgroundColor:
                  tooltipState.trade?.type === 'buy' ? 'rgb(var(--color-success))' : 'rgb(var(--color-danger))',
          }
        : undefined;

    return (
        <div {...props} className={classNames('relative overflow-visible', className)}>
            <TraderLayerContext value={traderLayerValue}>
                <SimplePriceChart
                    records={records}
                    className="size-full"
                    onResize={throttledSetContainerWidth}
                    onHover={(record) => {
                        setActiveRecord(record);
                        onHover?.(record);
                    }}
                    onPointClick={onPointClick}
                >
                    <Customized component={TraderLayer} />
                </SimplePriceChart>
            </TraderLayerContext>
            {tooltipState ? (
                <TradeTooltip
                    ref={(el: HTMLDivElement | null) => {
                        setTooltipWidth(el?.offsetWidth ?? 100);
                    }}
                    className="pointer-events-none absolute z-10"
                    style={tooltipStyle}
                    x={tooltipState.x}
                    y={tooltipState.y}
                    trade={tooltipState.trade}
                />
            ) : null}
        </div>
    );
});
