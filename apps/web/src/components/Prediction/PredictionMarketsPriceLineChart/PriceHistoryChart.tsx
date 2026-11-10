'use client';

import type { BetsPriceTimeRange, PredictionPlatform } from '@dimensiondev/enums';
import { ChartTooltip } from '@dimensiondev/ui/ChartTooltip';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo, type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { STALE_TIMES } from '#/constants/query.js';
import { toFixedTrimmed } from '#/helpers/polymarket.js';
import { type TimeDomain, zoomTimeDomain } from '#/helpers/prediction/zoomTimeDomain.js';
import { getBetsMarketPriceHistory } from '#/providers/prediction/getBetsMarketPriceHistory.js';
import type { BetsMarketWithSettings } from '#/types/prediction.js';

interface PriceHistoryChartProps {
    markets: BetsMarketWithSettings[];
    timeRange: BetsPriceTimeRange;
    platform: PredictionPlatform;
    outcomeId: string;
    onPayloadChange?: (payload?: Array<{ dataKey: string; value?: number }>) => void;
}

const ticksCount = 7;
const chartHeight = 166;
const chartMargin = { top: 5, right: 5, bottom: 5, left: 5 };
const yAxisWidth = 40;

function getPlotPosition(chart: HTMLDivElement, clientX: number, clientY: number) {
    const rect = chart.getBoundingClientRect();
    const width = rect.width - chartMargin.left - chartMargin.right - yAxisWidth;
    const x = clientX - rect.left - chartMargin.left;
    const y = clientY - rect.top;
    if (width <= 0 || x < 0 || x > width || y < chartMargin.top || y > rect.height - chartMargin.bottom) return;
    return { x, width, height: rect.height };
}

function splitTicks(min: number, max: number, count: number) {
    const step = (max - min) / (count - 1);
    const ticks = [];
    for (let i = 0; i < count; i += 1) {
        ticks.push(min + step * i);
    }

    return ticks;
}
function computeTicks(data: Array<Record<string, string | number>>, markets: BetsMarketWithSettings[]) {
    const selectedIds = markets.map((m) => m.questionId);
    const allPrices = data.flatMap((item) => {
        return Object.keys(item)
            .filter((key) => selectedIds.includes(key))
            .map((key) => (Number.isNaN(+item[key]) ? 0 : +item[key]));
    });
    return splitTicks(Math.min(...allPrices), Math.max(...allPrices), ticksCount);
}
function computeHorizontalPoints(tickCount: number, chartHeight: number) {
    const step = chartHeight / (tickCount - 1);
    const points: number[] = [];
    const middleIndex = Math.floor(tickCount / 2);

    for (let i = 0; i < tickCount; i += 1) {
        const point = chartHeight - step * i;

        if (i === middleIndex) {
            points.push(point);
        } else if (i < middleIndex) {
            points.push(point - (i === 0 ? 8 : 2));
        } else {
            points.push(point + (i === tickCount - 1 ? 8 : 2));
        }
    }

    return points;
}

const PriceHistoryChartContent = memo<PriceHistoryChartProps>(function PriceHistoryChartContent({
    markets,
    timeRange,
    platform,
    outcomeId,
    onPayloadChange,
}) {
    const selectedMarkets = useMemo(() => markets.filter((m) => m.selected), [markets]);
    const { data, isLoading, isRefetching, isRefetchError, error, isPending, refetch } = useQuery({
        queryKey: [
            'bets',
            'markets-price-history',
            platform,
            timeRange,
            selectedMarkets.map((m) => m.id).join(','),
            outcomeId,
        ],
        staleTime: STALE_TIMES.MINUTE_2,

        retry: false,
        queryFn: async ({ signal }) => {
            return getBetsMarketPriceHistory(platform, {
                markets: selectedMarkets,
                isSingleMarket: markets.length === 1,
                timeRange,
                outcomeId,
                signal,
            });
        },
    });
    const chartRef = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState<{ data: typeof data; domain: TimeDomain }>();
    const [drag, setDrag] = useState<{
        data: typeof data;
        pointerId: number;
        clientX: number;
        width: number;
        domain: TimeDomain;
    }>();
    const [hideTooltip, setHideTooltip] = useState(false);
    const fullDomain = useMemo<TimeDomain | undefined>(
        () => (data?.length ? [data[0].time, data[data.length - 1].time] : undefined),
        [data],
    );
    const domain = zoom?.data === data ? zoom?.domain : fullDomain;
    const isChartReady = !!data?.length && !isLoading && !isRefetching && !isRefetchError && !isPending && !error;
    const isDragging = !!drag && drag.data === data;
    const canPan = !!domain && !!fullDomain && domain[1] - domain[0] < fullDomain[1] - fullDomain[0];

    useEffect(() => {
        if (!drag) return;
        const chart = chartRef.current;
        const releasePointer = () => {
            if (chart?.hasPointerCapture(drag.pointerId)) chart.releasePointerCapture(drag.pointerId);
        };
        const stopDragging = () => {
            setDrag(undefined);
            releasePointer();
        };
        if (drag.data !== data || !isChartReady) {
            stopDragging();
            return;
        }
        window.addEventListener('blur', stopDragging);
        return () => {
            window.removeEventListener('blur', stopDragging);
            releasePointer();
        };
    }, [data, drag, isChartReady]);

    useEffect(() => {
        const chart = chartRef.current;
        if (!chart || !isChartReady || !fullDomain || !domain) return;

        // Accumulate wheel events before React renders the next frame.
        let currentDomain = domain;
        const onWheel = (event: WheelEvent) => {
            if (event.ctrlKey || event.metaKey) return;
            const plot = getPlotPosition(chart, event.clientX, event.clientY);
            if (!plot) return;

            // Keep wheel input in the plot even when the viewport reaches a limit.
            event.preventDefault();
            event.stopPropagation();
            if (isDragging || event.deltaY === 0) return;

            let delta = event.deltaY;
            if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= 16;
            else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= plot.height;

            const nextDomain = zoomTimeDomain(currentDomain, fullDomain, plot.x / plot.width, delta);
            if (nextDomain[0] === currentDomain[0] && nextDomain[1] === currentDomain[1]) return;

            currentDomain = nextDomain;
            setZoom({ data, domain: nextDomain });
            setHideTooltip(true);
            onPayloadChange?.();
        };

        chart.addEventListener('wheel', onWheel, { passive: false });
        return () => chart.removeEventListener('wheel', onWheel);
    }, [data, domain, fullDomain, isChartReady, isDragging, onPayloadChange]);

    const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || !canPan || !domain || isDragging) return;
        const plot = getPlotPosition(event.currentTarget, event.clientX, event.clientY);
        if (!plot) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        setDrag({ data, pointerId: event.pointerId, clientX: event.clientX, width: plot.width, domain });
        setHideTooltip(true);
        onPayloadChange?.();
    };

    const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (drag?.pointerId !== event.pointerId) return;
        setDrag(undefined);
        if (event.currentTarget.hasPointerCapture(event.pointerId))
            event.currentTarget.releasePointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
        if (!drag || !isDragging || !fullDomain || event.pointerId !== drag.pointerId) return;
        if (event.buttons !== 1) {
            handlePointerEnd(event);
            return;
        }
        const span = drag.domain[1] - drag.domain[0];
        const offset = ((event.clientX - drag.clientX) / drag.width) * span;
        const start = Math.max(fullDomain[0], Math.min(drag.domain[0] - offset, fullDomain[1] - span));
        setZoom({ data, domain: [start, start + span] });
    };

    const gridData = useMemo(() => {
        if (!data?.length) return;

        const ticks = computeTicks(data, selectedMarkets);
        const horizontalPoints = computeHorizontalPoints(ticks.length, chartHeight);

        return { ticks, horizontalPoints };
    }, [data, selectedMarkets]);

    if (isLoading || isRefetching || isRefetchError || isPending) return <Loading minHeight={chartHeight} />;
    if (error)
        return (
            <div
                style={{ height: chartHeight }}
                className="flex w-full items-center justify-center text-sm text-second"
            >
                <ClickableButton className="px-3 hover:underline" onClick={() => refetch()}>
                    <Trans>Retry</Trans>
                </ClickableButton>
            </div>
        );
    if (!data?.length || !selectedMarkets.length)
        return (
            <div style={{ height: chartHeight }} className="flex w-full">
                <NoResultsFallback size="sm" fill message={<Trans>There is no data available for display.</Trans>} />
            </div>
        );

    return (
        <div
            ref={chartRef}
            className="w-full"
            style={{
                height: chartHeight,
                cursor: isDragging ? 'grabbing' : canPan ? 'grab' : undefined,
                userSelect: canPan ? 'none' : undefined,
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            onLostPointerCapture={handlePointerEnd}
        >
            <ResponsiveContainer>
                <LineChart
                    data={data}
                    margin={chartMargin}
                    style={{ cursor: 'inherit' }}
                    onMouseMove={(e) => {
                        if (isDragging) return;
                        const time = e.activePayload?.[0]?.payload?.time;
                        const isVisible =
                            !!e.activePayload?.length && !!domain && time >= domain[0] && time <= domain[1];
                        setHideTooltip(!isVisible);
                        if (!isVisible) {
                            onPayloadChange?.();
                            return;
                        }
                        onPayloadChange?.(e.activePayload);
                    }}
                    onMouseLeave={() => {
                        onPayloadChange?.();
                    }}
                >
                    {selectedMarkets.map((market) => {
                        const lineColor =
                            markets.length === 1
                                ? market.outcomes.find((o) => o.id === outcomeId)?.color
                                : market.color;

                        return (
                            <Line
                                key={market.id}
                                type="monotone"
                                dataKey={market.questionId}
                                stroke={lineColor}
                                strokeWidth={2}
                                dot={false}
                                isAnimationActive={false}
                            />
                        );
                    })}
                    <XAxis dataKey="time" type="number" scale="linear" domain={domain} allowDataOverflow hide />
                    <YAxis
                        width={yAxisWidth}
                        type="number"
                        axisLine={false}
                        tickLine={false}
                        orientation="right"
                        interval="preserveStartEnd"
                        tick={{
                            className: 'text-second',
                            fontSize: 11,
                        }}
                        ticks={gridData?.ticks}
                        tickFormatter={(value) => `${toFixedTrimmed(value * 100, 1)}%`}
                        domain={([min, max]) => [min, max]}
                    />
                    <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        className="text-third"
                        stroke="currentColor"
                        horizontalPoints={gridData?.horizontalPoints}
                    />
                    <Tooltip<string, string>
                        active={hideTooltip ? false : undefined}
                        cursor={{ strokeDasharray: '3 3' }}
                        content={ChartTooltip(markets, outcomeId)}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
});

export const PriceHistoryChart = memo<PriceHistoryChartProps>(function PriceHistoryChart(props) {
    const { platform, timeRange, outcomeId, markets } = props;
    const selectedIds = markets.filter((market) => market.selected).map((market) => market.id);

    // Switching datasets resets the viewport even when the next period is cached.
    return <PriceHistoryChartContent key={JSON.stringify([platform, timeRange, outcomeId, selectedIds])} {...props} />;
});
