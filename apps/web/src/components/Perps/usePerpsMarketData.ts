'use client';

import {
    buildCoinInfo,
    type PerpAssetContext,
    type PerpCoinInfo,
    pickRawAssetCtxForCoin,
    resolveCoinStatic,
} from '@dimensiondev/perps-core';
import { perpsQueryKeys, usePerpsClient, usePerpsMarkets } from '@dimensiondev/perps-react';
import { useQueryClient } from '@tanstack/react-query';
import BigNumber from 'bignumber.js';
import { useEffect, useMemo, useRef, useState } from 'react';

import { toDisplayPerpsMarketName, toRawPerpsMarketName } from '#/components/Perps/marketSelection.js';
import { fetchPerpsMarketSnapshot } from '#/components/Perps/perpsMarketSnapshot.js';
import { createVisibleDelivery } from '#/helpers/createVisibleDelivery.js';
import { capturePerpsEvent, formatPerpsTelemetryToken } from '#/providers/telemetry/capturePerpsEvent.js';
import { EventId } from '#/providers/types/Telemetry.js';

// Keep the latest all-dex asset contexts per live PerpsClient so switching `[coin]` markets
// renders prices on the first frame instead of flashing metric skeletons while waiting for the next tick.
const latestContextsByClient = new WeakMap<object, Array<[string, PerpAssetContext[]]>>();

export function usePerpsMarketData(selectedCoin: string) {
    const client = usePerpsClient();
    const queryClient = useQueryClient();
    const marketsQuery = usePerpsMarkets();
    const [contexts, setContexts] = useState<Array<[string, PerpAssetContext[]]>>(
        () => latestContextsByClient.get(client) ?? [],
    );
    const [subscriptionError, setSubscriptionError] = useState<Error | null>(null);
    // Bumped on every live frame, so a late snapshot that lost the race never rolls prices back.
    const streamVersion = useRef(0);
    const contextsSource = useRef<'snapshot' | 'stream'>('stream');

    useEffect(() => {
        let disposed = false;
        let subscription: { unsubscribe(): Promise<void> } | undefined;
        let retryTimer: ReturnType<typeof setTimeout> | undefined;
        // Every frame rebuilds the whole market list, so a hidden page waits.
        const delivery = createVisibleDelivery(setContexts);
        const connect = () => {
            client.subscriptions
                .allDexsAssetCtxs((event) => {
                    if (!disposed) {
                        streamVersion.current += 1;
                        contextsSource.current = 'stream';
                        latestContextsByClient.set(client, event.ctxs);
                        delivery.push(event.ctxs);
                    }
                })
                .then((value) => {
                    if (disposed) void value.unsubscribe();
                    else {
                        subscription = value;
                        setSubscriptionError(null);
                    }
                })
                .catch((cause: unknown) => {
                    if (disposed) return;
                    setSubscriptionError(cause instanceof Error ? cause : new Error('Market stream failed'));
                    retryTimer = setTimeout(connect, 3_000);
                });
        };
        connect();
        return () => {
            disposed = true;
            clearTimeout(retryTimer);
            delivery.dispose();
            void subscription?.unsubscribe();
        };
    }, [client]);

    // The snapshot seeds the markets cache and the first price while the stream connects (#11611).
    useEffect(() => {
        if (latestContextsByClient.has(client) && queryClient.getQueryData(perpsQueryKeys.markets())) return;
        let disposed = false;
        const version = streamVersion.current;
        void fetchPerpsMarketSnapshot()
            .then((snapshot) => {
                if (disposed) return;
                // Metadata is not price data: seed the markets cache even when the stream already won.
                queryClient.setQueryData(perpsQueryKeys.markets(), snapshot.metas);
                if (version !== streamVersion.current || latestContextsByClient.has(client)) return;
                contextsSource.current = 'snapshot';
                latestContextsByClient.set(client, snapshot.contexts);
                setContexts(snapshot.contexts);
            })
            .catch(() => {
                // The stream remains the source of truth; a failed seed only keeps the skeleton phase longer.
            });
        return () => {
            disposed = true;
        };
    }, [client, queryClient]);

    const marketStaticParts = useMemo(() => {
        if (!marketsQuery.data) return [];
        return marketsQuery.data.flatMap((metadata) =>
            metadata.universe.flatMap(({ name }) => {
                const staticPart = resolveCoinStatic(marketsQuery.data, name);
                return staticPart ? [staticPart] : [];
            }),
        );
    }, [marketsQuery.data]);

    const markets = useMemo(() => {
        const values = marketStaticParts.map((staticPart) => {
            const info = buildCoinInfo(
                staticPart,
                pickRawAssetCtxForCoin(contexts, staticPart.dex, staticPart.coinIndexInUniverse),
            );
            const markPrice = new BigNumber(info.assetCtx?.markPx ?? '');
            const previousDayPrice = new BigNumber(info.assetCtx?.prevDayPx ?? '');
            const openInterest = new BigNumber(info.assetCtx?.openInterest ?? '');
            return {
                coin: toDisplayPerpsMarketName(staticPart.meta.name),
                // Hyperliquid keeps delisted markets (MATIC after POL, ...) in the universe.
                isDelisted: staticPart.meta.isDelisted === true,
                maxLeverage: info.maxLeverage,
                szDecimals: info.szDecimals,
                lastPrice: info.assetCtx?.markPx,
                priceChange:
                    markPrice.isFinite() && previousDayPrice.isFinite()
                        ? markPrice.minus(previousDayPrice).toFixed()
                        : undefined,
                priceChangeRatio: info.priceDiffRatio,
                fundingRate: info.assetCtx?.funding,
                volume: info.assetCtx?.dayNtlVlm,
                openInterest:
                    markPrice.isFinite() && openInterest.isFinite()
                        ? markPrice.multipliedBy(openInterest).toFixed()
                        : undefined,
            };
        });
        return values;
    }, [contexts, marketStaticParts]);

    const coinInfo = useMemo<PerpCoinInfo | null>(() => {
        if (!marketsQuery.data) return null;
        const staticPart = resolveCoinStatic(marketsQuery.data, toRawPerpsMarketName(selectedCoin));
        if (!staticPart) return null;
        return buildCoinInfo(
            staticPart,
            pickRawAssetCtxForCoin(contexts, staticPart.dex, staticPart.coinIndexInUniverse),
        );
    }, [contexts, marketsQuery.data, selectedCoin]);

    // First-valid-price timing: one report per market view, from mount (or market switch) to the
    // first mark price, tagged with what delivered it (#11611 acceptance metric, P90 < 2 s).
    const firstPriceRef = useRef<{ coin: string; mountedAt: number } | null>(null);
    useEffect(() => {
        if (!firstPriceRef.current || firstPriceRef.current.coin !== selectedCoin) {
            firstPriceRef.current = { coin: selectedCoin, mountedAt: performance.now() };
        }
        const markPx = coinInfo?.assetCtx?.markPx;
        // `mountedAt: 0` marks the view as already reported.
        if (!markPx || firstPriceRef.current.mountedAt === 0) return;
        const durationMs = Math.round(performance.now() - firstPriceRef.current.mountedAt);
        firstPriceRef.current = { coin: selectedCoin, mountedAt: 0 };
        capturePerpsEvent(EventId.PERPS_FIRST_PRICE, {
            duration_ms: durationMs,
            source: contextsSource.current,
            token: formatPerpsTelemetryToken(selectedCoin, coinInfo?.maxLeverage),
        });
    }, [coinInfo, selectedCoin]);

    return {
        coinInfo,
        markets,
        isLoading: marketsQuery.isLoading,
        error: marketsQuery.error || subscriptionError,
        rawCoin: toRawPerpsMarketName(selectedCoin),
    };
}
