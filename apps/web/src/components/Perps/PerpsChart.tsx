'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import type { PerpsIntent } from '@dimensiondev/iframe-bridge';
import {
    type ChartApi,
    createOrderLinesPrimitive,
    createTradeMarkersPrimitive,
    type OrderLine,
    type TradeMarker,
} from '@dimensiondev/kline-core';
import {
    KlineChart,
    type KlineDrawingsToolbarConfig,
    type KlineToolbarConfig,
    resolveKlineMessages,
} from '@dimensiondev/kline-core/react';
import { createHyperliquidDataFeed } from '@dimensiondev/kline-hyperliquid';
import { getPerpsDexes } from '@dimensiondev/perps/getPerpsDexes';
import { perpsAggregatedFillsQueryKey } from '@dimensiondev/perps/perpsAccountSubscriptions';
import {
    canonicalizePerpsPrice,
    formatPerpsPnl,
    formatPerpsPrice,
    formatPerpsReturnOnEquity,
    formatPerpsSize,
} from '@dimensiondev/perps-core/utils';
import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsOpenOrdersQueryOptions,
    usePerpsClient,
    usePerpsMarkets,
} from '@dimensiondev/perps-react';
import { Badge } from '@dimensiondev/ui/Badge';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { formatAddressEthereum } from '@dimensiondev/web3/utils/formatAddress';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useQueries, useQuery } from '@tanstack/react-query';
import { memo, type MouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { createVisibleDataFeed } from '#/components/Perps/createVisibleDataFeed.js';
import { toDisplayPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { isOpenOrderEditChanged, isValidOpenOrderEdit } from '#/components/Perps/openOrderEdit.js';
import { getOpenOrderPresentation, type OpenOrderDirection } from '#/components/Perps/openOrderPresentation.js';
import { resolvePerpsChartChangeType } from '#/components/Perps/perpsChartTelemetry.js';
import {
    resolvePerpsChartLineColors,
    resolvePerpsChartOverlayColors,
    resolvePerpsKlineTheme,
} from '#/components/Perps/perpsKlineTheme.js';
import { getPerpsPositionPnl } from '#/components/Perps/perpsPositionRisk.js';
import styles from '#/components/Perps/PerpsResponsive.module.css';
import { PerpsTraderIdentity } from '#/components/Perps/PerpsTraderIdentity.js';
import { toPerpsTradeMarkers } from '#/components/Perps/perpsTraderOverlay.js';
import { STALE_TIMES } from '#/constants/query.js';
import { useFestiveSkin } from '#/hooks/useFestiveSkin.js';
import { useIsDarkMode } from '#/hooks/useIsDarkMode.js';
import { useLocale } from '#/hooks/useLocale.js';
import { useWalletSocialIdentity } from '#/hooks/useWalletSocialIdentity.js';
import { capturePerpsEvent } from '#/providers/telemetry/capturePerpsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

interface Props {
    coin: string;
    szDecimals?: number;
    displayCoin?: string;
    address?: PerpsAddress;
    telemetryToken: string;
    /** Receives the edit-tpsl / cancel-order intents raised by dragging or dismissing a TP/SL line. */
    onIntent?: (intent: PerpsIntent) => void;
    /** Another trader (`?trader=`) whose fills and position are drawn read-only over the candles. */
    overlayAddress?: PerpsAddress;
    /** Hides the other trader again; the chip over the chart offers it when given. */
    onOverlayClose?: () => void;
}

type OrderLineTarget =
    | {
          kind: 'trigger';
          coin: string;
          orderId: string;
          isTakeProfit: boolean;
          isPositionTpsl: boolean;
      }
    | {
          kind: 'limit';
          coin: string;
          orderId: string;
          limitPrice: string;
      };

/** The open position in the chart's market; its line's PnL is filled in on every draw from the last candle. */
interface PositionLineSource {
    line: OrderLine;
    sizeText: string | undefined;
    size: string;
    entryPrice: string;
    leverage: number;
}

function translateLimitOrderLabel(direction: OpenOrderDirection) {
    switch (direction) {
        case 'long':
            return t`Limit Long`;
        case 'short':
            return t`Limit Short`;
        case 'close-long':
            return t`Close Long`;
        case 'close-short':
            return t`Close Short`;
    }
}

function formatPositionLineDetail(source: PositionLineSource, lastPrice: number | undefined) {
    const pnl =
        lastPrice === undefined
            ? null
            : getPerpsPositionPnl({
                  size: source.size,
                  entryPrice: source.entryPrice,
                  markPrice: lastPrice,
                  leverage: source.leverage,
              });
    const parts = [source.sizeText];
    if (pnl) {
        parts.push(
            pnl.returnOnEquity
                ? `${formatPerpsPnl(pnl.pnl)} (${formatPerpsReturnOnEquity(pnl.returnOnEquity)})`
                : formatPerpsPnl(pnl.pnl),
        );
    }
    const text = parts.filter(Boolean).join(ORDER_LINE_DETAIL_SPACER);
    return text ? `${ORDER_LINE_DETAIL_SPACER}${text}` : undefined;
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
// Nobody streams another trader's account to this page: poll their position and fills instead.
const OVERLAY_STALE_MS = 30_000;
const OVERLAY_REFETCH_MS = 60_000;
// A full fills page weighs about a tenth of Hyperliquid's per-minute request budget, so it is polled rarely.
const OVERLAY_FILLS_REFETCH_MS = 5 * 60_000;

/** The HIP-3 dex a market belongs to: `xyz` for `xyz:TSLA`, the main dex (`''`) otherwise. */
function getPerpsCoinDex(coin: string) {
    const separatorIndex = coin.indexOf(':');
    return separatorIndex > 0 ? coin.slice(0, separatorIndex) : '';
}

const PLAYGROUND_TIME_SCALE = { rightOffsetPixels: 72 } as const;
const PLAYGROUND_PANE_LAYOUT = { separatorVisible: false } as const;

export const PerpsChart = memo(function PerpsChart({
    coin,
    szDecimals,
    displayCoin = coin,
    address,
    telemetryToken,
    onIntent,
    overlayAddress,
    onOverlayClose,
}: Props) {
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const mounted = useMounted();
    const isDarkMode = useIsDarkMode();
    const isMobile = useIsMedium('max');
    const locale = useLocale();
    const chartMessages = useMemo(() => resolveKlineMessages(locale), [locale]);
    const [chartApi, setChartApi] = useState<ChartApi | null>(null);
    const datafeed = useMemo(() => createVisibleDataFeed(createHyperliquidDataFeed(client)), [client]);
    const baseTheme = resolvePerpsKlineTheme(isDarkMode, useFestiveSkin());
    // The OHLC line is one unbroken row on the canvas: at the default 12px it runs into the price axis.
    const theme = useMemo(() => (isMobile ? { ...baseTheme, fontSize: 10 } : baseTheme), [baseTheme, isMobile]);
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
            toPerpsTradeMarkers(fills.data, coin, (fill) => {
                const direction = translateFillDirection(fill.dir);
                return szDecimals === undefined
                    ? direction
                    : t`${direction}: ${formatPerpsSize(fill.sz, szDecimals)} at ${formatPerpsPrice(fill.px, szDecimals)}`;
            }),
        [coin, fills.data, szDecimals],
    );
    // The viewer's own address needs nothing extra: their fills and position are drawn already.
    const isOwnOverlay = Boolean(address && overlayAddress?.toLowerCase() === address.toLowerCase());
    const overlayTrader = overlayAddress && !isOwnOverlay ? overlayAddress : undefined;
    const { data: overlayIdentity } = useWalletSocialIdentity(overlayAddress ?? '', {
        enabled: Boolean(overlayTrader),
        staleTime: STALE_TIMES.HOUR_1,
        gcTime: STALE_TIMES.HOUR_1,
    });
    const overlayName = overlayTrader ? overlayIdentity?.name || formatAddressEthereum(overlayTrader, 4) : '';
    const overlayFills = useQuery({
        queryKey: overlayTrader ? perpsAggregatedFillsQueryKey(overlayTrader) : ['perps', 'fills', 'no-overlay'],
        queryFn: ({ signal }) => client.info.userFills({ user: overlayTrader!, aggregateByTime: true }, signal),
        enabled: Boolean(overlayTrader),
        staleTime: OVERLAY_FILLS_REFETCH_MS,
        refetchInterval: OVERLAY_FILLS_REFETCH_MS,
    });
    const overlayAccount = useQuery({
        ...perpsAccountQueryOptions(client, overlayTrader as PerpsAddress, getPerpsCoinDex(coin)),
        enabled: Boolean(overlayTrader),
        staleTime: OVERLAY_STALE_MS,
        refetchInterval: OVERLAY_REFETCH_MS,
    });
    const overlayMarkers = useMemo<TradeMarker[]>(
        () =>
            overlayTrader
                ? toPerpsTradeMarkers(overlayFills.data, coin, (fill) => {
                      const direction = translateFillDirection(fill.dir);
                      return szDecimals === undefined
                          ? t`${overlayName}: ${direction}`
                          : t`${overlayName}: ${direction} ${formatPerpsSize(fill.sz, szDecimals)} at ${formatPerpsPrice(fill.px, szDecimals)}`;
                  })
                : [],
        [coin, overlayFills.data, overlayName, overlayTrader, szDecimals],
    );
    const overlayColors = resolvePerpsChartOverlayColors(isDarkMode);
    const overlayPositionLine = useMemo<OrderLine | null>(() => {
        if (!overlayTrader) return null;
        const position = overlayAccount.data?.assetPositions.find((item) => item.position.coin === coin)?.position;
        const entryPrice = Number(position?.entryPx);
        if (!position || !Number.isFinite(entryPrice) || entryPrice <= 0) return null;
        const size = position.szi.replace('-', '');
        // Read-only: no drag, no cancel, and no target, so the line raises no intent. Size only, never PnL.
        return {
            id: 'trader-overlay-position',
            price: entryPrice,
            label: t`${overlayName} entry`,
            detail: `${ORDER_LINE_DETAIL_SPACER}${szDecimals === undefined ? size : formatPerpsSize(size, szDecimals)} ${displayCoin}`,
            color: Number(position.szi) >= 0 ? overlayColors.buy : overlayColors.sell,
            lineStyle: 'dashed',
        };
    }, [coin, displayCoin, overlayAccount.data, overlayColors, overlayName, overlayTrader, szDecimals]);
    const interactive = Boolean(onIntent);
    const lineColors = resolvePerpsChartLineColors(isDarkMode);
    const { orderLines, positionLine, orderLineTargets } = useMemo(() => {
        const positions = accountQueries.flatMap((query) => query.data?.assetPositions ?? []);
        const orders = orderQueries.flatMap((query) => query.data ?? []);
        const position = positions.find((item) => item.position.coin === coin)?.position;
        const lines: OrderLine[] = [];
        const targets = new Map<string, OrderLineTarget>();
        let positionSource: PositionLineSource | null = null;
        const entryPrice = Number(position?.entryPx);
        if (position && Number.isFinite(entryPrice)) {
            const isLong = Number(position.szi) >= 0;
            positionSource = {
                line: {
                    id: `position-${coin}`,
                    price: entryPrice,
                    label: t`Position`,
                    color: isLong ? lineColors.long : lineColors.short,
                    lineStyle: 'solid',
                },
                sizeText:
                    szDecimals === undefined
                        ? displayCoin
                        : `${formatPerpsSize(position.szi.replace('-', ''), szDecimals)} ${displayCoin}`,
                size: position.szi,
                entryPrice: position.entryPx,
                leverage: position.leverage.value,
            };
            const liquidationPrice = Number(position.liquidationPx);
            // A position with no liquidation price (fully collateralised) gets no line.
            if (position.liquidationPx && Number.isFinite(liquidationPrice) && liquidationPrice > 0) {
                lines.push({
                    id: `liquidation-${coin}`,
                    price: liquidationPrice,
                    label: t`Liq.`,
                    color: lineColors.liquidation,
                    lineStyle: 'dashed',
                    lineWidth: 2,
                });
            }
        }

        for (const order of orders) {
            if (order.coin !== coin) continue;
            const orderId = String(order.oid);
            if (!order.isTrigger && order.orderType === 'Limit') {
                const price = Number(order.limitPx);
                if (!Number.isFinite(price) || price <= 0) continue;
                const { direction } = getOpenOrderPresentation(order);
                const id = `limit-${order.oid}`;
                targets.set(id, { kind: 'limit', coin: order.coin, orderId, limitPrice: order.limitPx });
                lines.push({
                    id,
                    price,
                    label: translateLimitOrderLabel(direction),
                    detail: `${ORDER_LINE_DETAIL_SPACER}${szDecimals === undefined ? order.sz : formatPerpsSize(order.sz, szDecimals)}`,
                    color: order.side === 'B' ? lineColors.long : lineColors.short,
                    // Dragging only proposes a new price: the wallet's Modify Order sheet asks for confirmation.
                    draggable: interactive && szDecimals !== undefined,
                    cancellable: interactive,
                });
                continue;
            }
            if (!order.reduceOnly || !order.isTrigger) continue;
            const price = Number(order.triggerPx);
            if (!Number.isFinite(price)) continue;
            const isTakeProfit = order.orderType.startsWith('Take Profit');
            const size = order.isPositionTpsl && Number(order.sz) === 0 ? position?.szi.replace('-', '') : order.sz;
            const id = `trigger-${order.oid}`;
            targets.set(id, {
                kind: 'trigger',
                coin: order.coin,
                orderId,
                isTakeProfit,
                isPositionTpsl: order.isPositionTpsl,
            });
            lines.push({
                id,
                price,
                label: isTakeProfit ? t`Take Profit` : t`Stop Loss`,
                detail:
                    size === undefined
                        ? undefined
                        : `${ORDER_LINE_DETAIL_SPACER}${szDecimals === undefined ? size : formatPerpsSize(size, szDecimals)}`,
                color: isTakeProfit ? lineColors.long : lineColors.short,
                // Only a whole-position TP/SL can be re-placed through the position TP/SL drawer.
                draggable: interactive && order.isPositionTpsl,
                cancellable: interactive,
            });
        }

        return { orderLines: lines, positionLine: positionSource, orderLineTargets: targets };
    }, [accountQueries, coin, displayCoin, interactive, lineColors, orderQueries, szDecimals]);
    const tradeMarkersRef = useRef(tradeMarkers);
    const overlayMarkersRef = useRef(overlayMarkers);
    const overlayColorsRef = useRef(overlayColors);
    const overlayPositionLineRef = useRef(overlayPositionLine);
    const orderLinesRef = useRef(orderLines);
    const positionLineRef = useRef(positionLine);
    const orderLineTargetsRef = useRef(orderLineTargets);
    const onIntentRef = useRef(onIntent);
    const szDecimalsRef = useRef(szDecimals);
    tradeMarkersRef.current = tradeMarkers;
    overlayMarkersRef.current = overlayMarkers;
    overlayColorsRef.current = overlayColors;
    overlayPositionLineRef.current = overlayPositionLine;
    orderLinesRef.current = orderLines;
    positionLineRef.current = positionLine;
    orderLineTargetsRef.current = orderLineTargets;
    onIntentRef.current = onIntent;
    szDecimalsRef.current = szDecimals;

    useEffect(() => {
        if (!chartApi) return;
        const removeMarkers = chartApi.registerPrimitive(
            'main',
            createTradeMarkersPrimitive({ markers: () => tradeMarkersRef.current }),
        );
        // The built-in markers paint buys and sells in the theme's up and down colours; the other
        // trader's set gets its own pair by handing the same primitive a recoloured theme.
        const overlayMarkersPrimitive = createTradeMarkersPrimitive({ markers: () => overlayMarkersRef.current });
        const removeOverlayMarkers = chartApi.registerPrimitive('main', {
            id: 'trader-overlay-markers',
            draw(ctx, converter, candles, theme) {
                const colors = overlayColorsRef.current;
                overlayMarkersPrimitive.draw(ctx, converter, candles, {
                    ...theme,
                    upColor: colors.buy,
                    downColor: colors.sell,
                });
            },
            hitTest: overlayMarkersPrimitive.hitTest?.bind(overlayMarkersPrimitive),
        });
        // The primitives are registered once per chart. Live PnL rides the chart's own repaint: every
        // draw hands over the candles, the last close is kept here, and `lines()` rebuilds only the
        // position line's text, and only when that price or the line data changed. No React render
        // and no primitive re-registration happens on a price tick.
        let lastPrice: number | undefined;
        let cache: {
            lastPrice: number | undefined;
            orderLines: readonly OrderLine[];
            position: PositionLineSource | null;
            overlayLine: OrderLine | null;
            lines: readonly OrderLine[];
        } | null = null;
        const getLines = () => {
            const currentOrderLines = orderLinesRef.current;
            const position = positionLineRef.current;
            const overlayLine = overlayPositionLineRef.current;
            if (
                cache?.orderLines === currentOrderLines &&
                cache.position === position &&
                cache.overlayLine === overlayLine &&
                cache.lastPrice === lastPrice
            ) {
                return cache.lines;
            }
            const ownLines = position
                ? [{ ...position.line, detail: formatPositionLineDetail(position, lastPrice) }, ...currentOrderLines]
                : currentOrderLines;
            // The other trader's line goes first so the viewer's own lines paint over it.
            const lines = overlayLine ? [overlayLine, ...ownLines] : ownLines;
            cache = { lastPrice, orderLines: currentOrderLines, position, overlayLine, lines };
            return lines;
        };
        const orderLinesPrimitive = createOrderLinesPrimitive({
            lines: getLines,
            onPriceChange(id, newPrice) {
                const target = orderLineTargetsRef.current.get(id);
                const currentSzDecimals = szDecimalsRef.current;
                if (!target || currentSzDecimals === undefined || !Number.isFinite(newPrice) || newPrice <= 0) return;
                const price = canonicalizePerpsPrice(newPrice, currentSzDecimals);
                if (target.kind === 'limit') {
                    if (
                        !isValidOpenOrderEdit(price, 'price', currentSzDecimals) ||
                        !isOpenOrderEditChanged(price, target.limitPrice)
                    ) {
                        return;
                    }
                    // The same modify the Open Orders table submits, opened in the wallet's Modify Order
                    // sheet so the old → new price is confirmed before anything is sent.
                    onIntentRef.current?.({
                        kind: 'modify-order',
                        coin: toDisplayPerpsMarketName(target.coin),
                        orderId: target.orderId,
                        field: 'price',
                        value: price,
                    });
                    return;
                }
                if (!target.isPositionTpsl) return;
                onIntentRef.current?.({
                    kind: 'edit-tpsl',
                    coin: toDisplayPerpsMarketName(target.coin),
                    positionId: target.coin,
                    ...(target.isTakeProfit ? { tpPrice: price } : { slPrice: price }),
                });
            },
            onCancel(id) {
                const target = orderLineTargetsRef.current.get(id);
                if (!target) return;
                onIntentRef.current?.({
                    kind: 'cancel-order',
                    coin: toDisplayPerpsMarketName(target.coin),
                    orderId: target.orderId,
                });
            },
        });
        const removeLines = chartApi.registerPrimitive('main', {
            id: orderLinesPrimitive.id,
            draw(ctx, converter, candles, theme) {
                // While a new symbol or interval loads the bars may still be the previous market's.
                const close = chartApi.isLoading() ? undefined : candles.at(-1)?.close;
                lastPrice = close !== undefined && Number.isFinite(close) && close > 0 ? close : undefined;
                orderLinesPrimitive.draw(ctx, converter, candles, theme);
            },
            hitTest: orderLinesPrimitive.hitTest?.bind(orderLinesPrimitive),
            hitTestPointer: orderLinesPrimitive.hitTestPointer?.bind(orderLinesPrimitive),
            onGesture: orderLinesPrimitive.onGesture?.bind(orderLinesPrimitive),
        });
        return () => {
            removeLines();
            removeOverlayMarkers();
            removeMarkers();
        };
    }, [chartApi]);

    useEffect(() => {
        chartApi?.invalidate();
    }, [chartApi, orderLines, positionLine, tradeMarkers, overlayMarkers, overlayColors, overlayPositionLine]);

    const overlayLastTradeDate = useMemo(() => {
        const markers = isOwnOverlay ? tradeMarkers : overlayMarkers;
        if (!overlayAddress || !markers.length) return;
        const latest = Math.max(...markers.map((marker) => marker.time));
        return new Date(latest).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
    }, [isOwnOverlay, locale, overlayAddress, overlayMarkers, tradeMarkers]);

    // "No trades" only once the history has loaded, and judged on the set actually drawn.
    const overlayHasNoTrades = isOwnOverlay
        ? fills.isSuccess && tradeMarkers.length === 0
        : overlayFills.isSuccess && overlayMarkers.length === 0;

    const handleToolbarClick = useCallback(
        (event: MouseEvent<HTMLElement>) => {
            const type = resolvePerpsChartChangeType(event.target as Element, event.currentTarget, chartMessages);
            if (type) capturePerpsEvent(EventId.PERPS_CHART_CHANGE, { token: telemetryToken, type });
        },
        [chartMessages, telemetryToken],
    );

    return (
        <section
            data-testid="perps-chart"
            aria-label={t`${displayCoin} price chart`}
            className={cn(
                styles.chart,
                'flex min-w-0 flex-col overflow-hidden border-b border-r border-line bg-primaryBottom text-main',
            )}
            onClickCapture={handleToolbarClick}
        >
            {overlayAddress ? (
                <div
                    data-testid="perps-chart-trader-overlay"
                    className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3 text-xs"
                >
                    <Badge tone="highlight" className="min-w-0">
                        <Trans>
                            Trades by <PerpsTraderIdentity address={overlayAddress} avatarSize={14} />
                        </Trans>
                    </Badge>
                    {overlayHasNoTrades ? (
                        <Badge className="min-w-0 truncate">
                            <Trans>No trades in this market</Trans>
                        </Badge>
                    ) : overlayLastTradeDate ? (
                        // Their trades may lie outside the candles on screen: say how far back to look.
                        <Badge className="min-w-0 truncate">
                            <Trans>Last trade {overlayLastTradeDate}</Trans>
                        </Badge>
                    ) : null}
                    {onOverlayClose ? (
                        <CloseButton size="sm" label={t`Hide trades`} className="ml-auto" onClick={onOverlayClose} />
                    ) : null}
                </div>
            ) : null}
            <div className="relative min-h-0 flex-1">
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
                        onIntervalChange={() =>
                            capturePerpsEvent(EventId.PERPS_CHART_CHANGE, { token: telemetryToken, type: 'time' })
                        }
                        onChartTypeChange={() =>
                            capturePerpsEvent(EventId.PERPS_CHART_CHANGE, {
                                token: telemetryToken,
                                type: 'graph type',
                            })
                        }
                        onPriceScaleModeChange={() =>
                            capturePerpsEvent(EventId.PERPS_CHART_CHANGE, {
                                token: telemetryToken,
                                type: 'y axis type',
                            })
                        }
                        loadingFallback={<LoadingIcon size="lg" />}
                    />
                ) : (
                    <div className="flex size-full items-center justify-center">
                        <LoadingIcon size="lg" />
                    </div>
                )}
            </div>
        </section>
    );
});
