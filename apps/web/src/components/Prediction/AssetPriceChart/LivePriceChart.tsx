'use client';

import { PredictionRecurrence } from '@dimensiondev/polymarket/types';
import { Liveline } from 'liveline';
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

import {
    CRYPTO_PRICE_CHART_LABEL_INSET,
    CRYPTO_PRICE_CHART_MARGIN,
    getCryptoPricePlotHeight,
    getLivePriceChartRightMargin,
    LIVELINE_LABEL_FONT,
} from '#/components/Prediction/AssetPriceChart/chartLayout.js';
import { CryptoPriceTargetOverlay } from '#/components/Prediction/AssetPriceChart/CryptoPriceTargetOverlay.js';
import { CRYPTO_PRICE_CHART_HEIGHT, type PredictionCrypto } from '#/constants/bets.js';
import { useCryptoLivePrices } from '#/hooks/prediction/useCryptoLivePrices.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { computeChartYRange, priceToChartY } from '#/providers/prediction/computeChartYRange.js';
import { computeCryptoPriceYTicks } from '#/providers/prediction/computeCryptoPriceYTicks.js';
import { formatCryptoPrice } from '#/providers/prediction/formatCryptoPrice.js';
import { resolveCryptoColor } from '#/providers/prediction/resolveCryptoColor.js';

interface LivePriceChartProps {
    crypto: PredictionCrypto;
    recurrence: PredictionRecurrence;
    priceToBeat?: number;
    onPriceUpdate?: (price: number) => void;
}

function recurrenceToSeconds(recurrence: PredictionRecurrence): number {
    switch (recurrence) {
        case PredictionRecurrence.FiveMinutes:
            return 300;
        case PredictionRecurrence.FifteenMinutes:
            return 900;
        case PredictionRecurrence.FourHours:
            return 14400;
        case PredictionRecurrence.Daily:
            return 86400;
        case PredictionRecurrence.Hour:
            return 3600;
        default:
            return 300;
    }
}

let labelMeasureContext: CanvasRenderingContext2D | null | undefined;

/** Measures a label the way liveline does: in its label font, with every digit as "8". */
function measureLivelineLabel(text: string): number {
    if (labelMeasureContext === undefined) labelMeasureContext = document.createElement('canvas').getContext('2d');
    if (!labelMeasureContext) return 0;
    labelMeasureContext.font = LIVELINE_LABEL_FONT;
    return labelMeasureContext.measureText(text.replace(/[0-9]/g, '8')).width;
}

export const LivePriceChart = memo<LivePriceChartProps>(function LivePriceChart({
    crypto,
    recurrence,
    priceToBeat,
    onPriceUpdate,
}) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [containerWidth, setContainerWidth] = useState(0);
    const isDark = useIsDarkMode();

    const { points, latestPrice } = useCryptoLivePrices(crypto, {
        onPriceUpdate,
    });

    useLayoutEffect(() => {
        const element = containerRef.current;
        if (!element) return;

        const updateWidth = () => {
            setContainerWidth(element.clientWidth);
        };

        updateWidth();
        const observer = new ResizeObserver(updateWidth);
        observer.observe(element);
        return () => {
            observer.disconnect();
        };
    }, []);

    // Draw every received point (the PolyBolt snapshot plus live ticks, capped in useCryptoLivePrices).
    // Clipping to a window picked at mount froze the line at the next window boundary.
    const windowSecs = recurrenceToSeconds(recurrence);
    const liveWindow = useMemo(() => {
        if (!points.length) return windowSecs;
        const nowSec = Date.now() / 1000;
        return Math.ceil(nowSec - points[0].time);
    }, [points, windowSecs]);

    const formatValue = useCallback((price: number) => formatCryptoPrice(crypto, price), [crypto]);

    const plotHeight = getCryptoPricePlotHeight();
    const values = useMemo(() => {
        const seriesValues = points.map((point) => point.value);
        if (priceToBeat !== undefined && Number.isFinite(priceToBeat)) {
            return [...seriesValues, priceToBeat];
        }
        return seriesValues;
    }, [points, priceToBeat]);
    const { ticks } = useMemo(() => computeCryptoPriceYTicks({ values }), [values]);
    const yRange = useMemo(
        () =>
            computeChartYRange(points, latestPrice ?? 0, {
                extraValues: priceToBeat !== undefined && Number.isFinite(priceToBeat) ? [priceToBeat] : undefined,
            }),
        [points, latestPrice, priceToBeat],
    );
    const yScale = useCallback(
        (value: number) => priceToChartY(value, yRange, CRYPTO_PRICE_CHART_MARGIN.top, plotHeight),
        [yRange, plotHeight],
    );

    // liveline places the price badge and Y-axis labels right of the plot, so the right margin has to
    // fit the widest formatted price or the badge sticks out of the chart and widens the page.
    const labelWidth = useMemo(() => {
        if (!latestPrice) return 0;
        const widest = Math.max(Math.abs(yRange.min), Math.abs(yRange.max), Math.abs(latestPrice));
        return measureLivelineLabel(formatValue(widest));
    }, [latestPrice, yRange, formatValue]);
    const rightMargin = getLivePriceChartRightMargin(labelWidth);
    const padding = useMemo(() => ({ ...CRYPTO_PRICE_CHART_MARGIN, right: rightMargin }), [rightMargin]);

    const showTarget =
        priceToBeat !== undefined && priceToBeat !== null && Number.isFinite(priceToBeat) && containerWidth > 0;
    const plotRight = containerWidth - rightMargin;
    const chartRight = containerWidth - CRYPTO_PRICE_CHART_LABEL_INSET;

    // Clip only horizontally as a backstop against the badge widening the page; it may still poke
    // a few px above the plot near the top edge.
    return (
        <div ref={containerRef} className="relative overflow-x-clip" style={{ height: CRYPTO_PRICE_CHART_HEIGHT }}>
            <Liveline
                data={points}
                value={latestPrice ?? 0}
                window={liveWindow}
                color={resolveCryptoColor(crypto)}
                fill
                pulse
                theme={isDark ? 'dark' : 'light'}
                formatValue={formatValue}
                padding={padding}
                loading={points.length === 0}
                style={{ height: CRYPTO_PRICE_CHART_HEIGHT, width: '100%' }}
            />
            {showTarget ? (
                <svg
                    className="pointer-events-none absolute inset-0 overflow-visible"
                    width={containerWidth}
                    height={CRYPTO_PRICE_CHART_HEIGHT}
                    aria-hidden
                >
                    <CryptoPriceTargetOverlay
                        priceToBeat={priceToBeat}
                        ticks={ticks}
                        yScale={yScale}
                        left={CRYPTO_PRICE_CHART_MARGIN.left}
                        plotRight={plotRight}
                        chartRight={chartRight}
                        plotTop={CRYPTO_PRICE_CHART_MARGIN.top}
                        plotHeight={plotHeight}
                        range={yRange}
                    />
                </svg>
            ) : null}
        </div>
    );
});
