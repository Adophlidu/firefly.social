'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import {
    type ChartApi,
    createOrderLinesPrimitive,
    createTradeMarkersPrimitive,
    type OrderLine,
    type TradeMarker,
} from '@dimensiondev/kline-core';
import { KlineChart, type KlineDrawingsToolbarConfig, type KlineToolbarConfig } from '@dimensiondev/kline-core/react';
import { createHyperliquidDataFeed } from '@dimensiondev/kline-hyperliquid';
import { formatPerpsPrice, formatPerpsSize } from '@dimensiondev/perps-core/utils';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsOpenOrdersQueryOptions,
    usePerpsClient,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { classNames } from '@dimensiondev/utils/classNames';
import { t } from '@lingui/core/macro';
import { useQueries, useQuery } from '@tanstack/react-query';
import { memo, useEffect, useMemo, useRef, useState } from 'react';

import { getPerpsDexes } from '#/components/Perps/getPerpsDexes.js';
import { perpsAggregatedFillsQueryKey } from '#/components/Perps/perpsAccountSubscriptions.js';
import { FIREFLY_DARK_KLINE_THEME, FIREFLY_LIGHT_KLINE_THEME } from '#/components/Perps/perpsKlineTheme.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useLocale } from '#/hooks/useLocale.js';

interface Props {
    coin: string;
    szDecimals?: number;
    displayCoin?: string;
    address?: PerpsAddress;
}

function translateFillDirection(direction: string) {
    switch (direction) {
        case 'Open Long':
            return t`Open Long`;
        case 'Close Long':
            return t`Close Long`;
        case 'Open Short':
            return t`Open Short`;
        case 'Close Short':
            return t`Close Short`;
        default:
            return direction;
    }
}

const DesktopToolbarConfig: KlineToolbarConfig = {
    density: 'compact',
    left: [
        { type: 'interval', presentation: 'inline' },
        { type: 'range', presentation: 'dropdown' },
        { type: 'chartType', presentation: 'dropdown' },
        { type: 'priceScale', presentation: 'dropdown' },
        { type: 'indicators', presentation: 'dropdown' },
    ],
    right: [{ type: 'screenshot' }, { type: 'fullscreen' }],
};
const MobileToolbarConfig: KlineToolbarConfig = {
    density: 'compact',
    left: [
        { type: 'interval', presentation: 'dropdown' },
        { type: 'range', presentation: 'dropdown' },
        { type: 'chartType', presentation: 'dropdown' },
        { type: 'priceScale', presentation: 'dropdown' },
        { type: 'indicators', presentation: 'dropdown' },
    ],
    right: [{ type: 'fullscreen' }],
};
const DrawingsToolbarConfig: KlineDrawingsToolbarConfig = {
    density: 'compact',
    top: [
        { type: 'cursor' },
        { type: 'toolGroup', tools: ['trend', 'extended', 'horizontal', 'vertical', 'ray'] },
        { type: 'toolGroup', tools: ['rect', 'fib'] },
        { type: 'toolGroup', tools: ['long', 'short'] },
        { type: 'toolGroup', tools: ['text', 'callout', 'pricelabel'] },
        { type: 'separator' },
        { type: 'magnet' },
        { type: 'undo' },
        { type: 'redo' },
        { type: 'delete' },
    ],
};
const ORDER_LINE_DETAIL_SPACER = '\u00A0\u00A0';
const PLAYGROUND_TIME_SCALE = { rightOffsetPixels: 72 } as const;
const PLAYGROUND_PANE_LAYOUT = { separatorVisible: false } as const;

export const PerpsChart = memo(function PerpsChart({ coin, szDecimals, displayCoin = coin, address }: Props) {
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const mounted = useMounted();
    const isDarkMode = useIsDarkMode();
    const isMobile = useIsMedium('max');
    const locale = useLocale();
    const [chartApi, setChartApi] = useState<ChartApi | null>(null);
    const datafeed = useMemo(() => createHyperliquidDataFeed(client), [client]);
    const theme = isDarkMode ? FIREFLY_DARK_KLINE_THEME : FIREFLY_LIGHT_KLINE_THEME;
    const dexes = useMemo(() => getPerpsDexes(markets.data), [markets.data]);
    const accountQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsAccountQueryOptions(client, address as PerpsAddress, dex),
            enabled: Boolean(address),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const orderQueries = useQueries({
        queries: dexes.map((dex) => ({
            ...perpsOpenOrdersQueryOptions(client, address as PerpsAddress, dex),
            enabled: Boolean(address),
            staleTime: Number.POSITIVE_INFINITY,
        })),
    });
    const fills = useQuery({
        queryKey: address ? perpsAggregatedFillsQueryKey(address) : ['perps', 'fills', 'disconnected'],
        queryFn: ({ signal }) => client.info.userFills({ user: address!, aggregateByTime: true }, signal),
        enabled: Boolean(address),
        staleTime: Number.POSITIVE_INFINITY,
    });
    const tradeMarkers = useMemo<TradeMarker[]>(
        () =>
            (fills.data ?? [])
                .filter((fill) => fill.coin === coin)
                .map((fill) => {
                    const direction = translateFillDirection(fill.dir);
                    return {
                        time: fill.time,
                        price: Number(fill.px),
                        side: fill.side === 'B' ? ('buy' as const) : ('sell' as const),
                        label:
                            szDecimals === undefined
                                ? direction
                                : t`${direction}: ${formatPerpsSize(fill.sz, szDecimals)} at ${formatPerpsPrice(fill.px, szDecimals)}`,
                    };
                })
                .filter((marker) => Number.isFinite(marker.price)),
        [coin, fills.data, szDecimals],
    );
    const orderLines = useMemo<OrderLine[]>(() => {
        const positions = accountQueries.flatMap((query) => query.data?.assetPositions ?? []);
        const orders = orderQueries.flatMap((query) => query.data ?? []);
        const position = positions.find((item) => item.position.coin === coin)?.position;
        const lines: OrderLine[] = [];
        const entryPrice = Number(position?.entryPx);
        if (position && Number.isFinite(entryPrice)) {
            lines.push({
                id: `position-${coin}`,
                price: entryPrice,
                label: t`Position`,
                detail:
                    szDecimals === undefined
                        ? `${ORDER_LINE_DETAIL_SPACER}${displayCoin}`
                        : `${ORDER_LINE_DETAIL_SPACER}${formatPerpsSize(position.szi.replace('-', ''), szDecimals)} ${displayCoin}`,
                color: Number(position.szi) >= 0 ? '#3dc233' : '#ff3545',
                lineStyle: 'solid',
            });
        }

        for (const order of orders) {
            if (order.coin !== coin || !order.reduceOnly || !order.isTrigger) continue;
            const price = Number(order.triggerPx);
            if (!Number.isFinite(price)) continue;
            const isTakeProfit = order.orderType.startsWith('Take Profit');
            const size = order.isPositionTpsl && Number(order.sz) === 0 ? position?.szi.replace('-', '') : order.sz;
            lines.push({
                id: `trigger-${order.oid}`,
                price,
                label: isTakeProfit ? t`Take Profit` : t`Stop Loss`,
                detail:
                    size === undefined
                        ? undefined
                        : `${ORDER_LINE_DETAIL_SPACER}${szDecimals === undefined ? size : formatPerpsSize(size, szDecimals)}`,
                color: isTakeProfit ? '#3dc233' : '#ff3545',
            });
        }

        return lines;
    }, [accountQueries, coin, displayCoin, orderQueries, szDecimals]);
    const tradeMarkersRef = useRef(tradeMarkers);
    const orderLinesRef = useRef(orderLines);
    tradeMarkersRef.current = tradeMarkers;
    orderLinesRef.current = orderLines;

    useEffect(() => {
        if (!chartApi) return;
        const removeMarkers = chartApi.registerPrimitive(
            'main',
            createTradeMarkersPrimitive({ markers: () => tradeMarkersRef.current }),
        );
        const removeLines = chartApi.registerPrimitive(
            'main',
            createOrderLinesPrimitive({ lines: () => orderLinesRef.current }),
        );
        return () => {
            removeLines();
            removeMarkers();
        };
    }, [chartApi]);

    useEffect(() => {
        chartApi?.invalidate();
    }, [chartApi, orderLines, tradeMarkers]);

    return (
        <section
            data-testid="perps-chart"
            aria-label={t`${displayCoin} price chart`}
            className={classNames(
                styles.chart,
                'min-w-0 overflow-hidden border-b border-r border-line bg-primaryBottom text-main',
            )}
        >
            {mounted ? (
                <KlineChart
                    datafeed={datafeed}
                    symbol={coin}
                    interval="15m"
                    locale={locale}
                    theme={theme}
                    timeScale={PLAYGROUND_TIME_SCALE}
                    paneLayout={PLAYGROUND_PANE_LAYOUT}
                    toolbar={isMobile ? MobileToolbarConfig : DesktopToolbarConfig}
                    drawingsToolbar={isMobile ? false : DrawingsToolbarConfig}
                    persistDrawings
                    apiRef={setChartApi}
                    loadingFallback={<LoadingIcon size={24} />}
                />
            ) : (
                <div className="flex size-full items-center justify-center">
                    <LoadingIcon size={24} />
                </div>
            )}
        </section>
    );
});
