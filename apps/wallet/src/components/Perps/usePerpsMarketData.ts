import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import {
    buildCoinInfo,
    type PerpAssetContext,
    pickRawAssetCtxForCoin,
    resolveCoinStatic,
} from '@dimensiondev/perps-core';
import { usePerpsClient, usePerpsMarkets } from '@dimensiondev/perps-react';
import type { ISubscription } from '@nktkas/hyperliquid';
import { useEffect, useMemo, useRef, useState } from 'react';

import { toRawPerpsCoin } from '#/components/Perps/perpsCoin.js';

const MARKET_POLL_INTERVAL = 5_000;
const MARKET_STREAM_TIMEOUT = 15_000;

interface ActiveAssetData {
    availableToTrade?: [string, string];
    leverage: {
        type: 'cross' | 'isolated';
        value: number;
    };
    markPx?: string;
    maxTradeSzs?: [string, string];
}

export function usePerpsMarketData(coin: string, address?: string) {
    const client = usePerpsClient();
    const markets = usePerpsMarkets();
    const [contexts, setContexts] = useState<Array<[string, PerpAssetContext[]]>>([]);
    const [activeAssetData, setActiveAssetData] = useState<ActiveAssetData | null>(null);
    const [shouldPollMarketData, setShouldPollMarketData] = useState(false);
    const marketStreamVersion = useRef(0);

    useEffect(() => {
        let disposed = false;
        let subscription: ISubscription | undefined;
        let streamTimer: ReturnType<typeof setTimeout> | undefined;
        const listenerController = new AbortController();
        const scheduleFallback = () => {
            clearTimeout(streamTimer);
            streamTimer = setTimeout(() => setShouldPollMarketData(true), MARKET_STREAM_TIMEOUT);
        };
        const handleFailure = (error: unknown) => {
            if (disposed) return;
            setShouldPollMarketData(true);
            captureException(ExceptionId.RUNTIME_ERROR, error, {
                handler: 'usePerpsMarketData',
                op: 'allDexsAssetCtxs',
            });
        };
        setShouldPollMarketData(false);
        scheduleFallback();
        void client.subscriptions
            .allDexsAssetCtxs((event) => {
                if (!disposed) {
                    marketStreamVersion.current += 1;
                    setShouldPollMarketData(false);
                    scheduleFallback();
                    setContexts(event.ctxs);
                }
            })
            .then((value) => {
                if (disposed) {
                    void value.unsubscribe();
                    return;
                }
                subscription = value;
                if (value.failureSignal.aborted) handleFailure(value.failureSignal.reason);
                else {
                    value.failureSignal.addEventListener('abort', () => handleFailure(value.failureSignal.reason), {
                        once: true,
                        signal: listenerController.signal,
                    });
                }
            })
            .catch(handleFailure);
        return () => {
            disposed = true;
            clearTimeout(streamTimer);
            listenerController.abort();
            void subscription?.unsubscribe();
        };
    }, [client]);

    const rawCoin = toRawPerpsCoin(coin);
    const staticPart = useMemo(
        () => (markets.data ? resolveCoinStatic(markets.data, rawCoin) : null),
        [markets.data, rawCoin],
    );

    useEffect(() => {
        if (!staticPart) return;

        const abortController = new AbortController();
        let pollTimer: ReturnType<typeof setTimeout> | undefined;
        const fetchContexts = async () => {
            const streamVersion = marketStreamVersion.current;
            try {
                const [, assetContexts] = await client.info.metaAndAssetCtxs(
                    { dex: staticPart.dex },
                    abortController.signal,
                );
                // A slower HTTP snapshot must not replace a newer stream update.
                if (abortController.signal.aborted || streamVersion !== marketStreamVersion.current) return;
                setContexts((current) => [
                    ...current.filter(([dex]) => dex !== staticPart.dex),
                    [staticPart.dex, assetContexts],
                ]);
            } catch (error) {
                if (!abortController.signal.aborted) {
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'usePerpsMarketData',
                        op: 'metaAndAssetCtxs',
                        coin: staticPart.meta.name,
                    });
                }
            } finally {
                if (shouldPollMarketData && !abortController.signal.aborted) {
                    pollTimer = setTimeout(() => void fetchContexts(), MARKET_POLL_INTERVAL);
                }
            }
        };
        void fetchContexts();

        return () => {
            abortController.abort();
            clearTimeout(pollTimer);
        };
    }, [client, shouldPollMarketData, staticPart]);

    useEffect(() => {
        if (!address || !staticPart) {
            setActiveAssetData(null);
            return;
        }

        let disposed = false;
        let subscription: { unsubscribe(): Promise<void> } | undefined;
        const params = { user: address as `0x${string}`, coin: staticPart.meta.name };
        void client.info
            .activeAssetData(params)
            .then((event) => {
                if (!disposed) setActiveAssetData(event as ActiveAssetData);
            })
            .catch((error) => {
                // Teardown on address/coin change — not a real failure (mirrors the
                // abortController guard in the metaAndAssetCtxs effect above).
                if (disposed) return;
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'usePerpsMarketData',
                    op: 'activeAssetData',
                    // staticPart is already in this effect's deps (unlike `coin`).
                    coin: staticPart.meta.name,
                    address: address ?? 'unknown',
                });
            });
        void client.subscriptions
            .activeAssetData(params, (event) => {
                if (!disposed) setActiveAssetData(event as ActiveAssetData);
            })
            .then((value) => {
                if (disposed) void value.unsubscribe();
                else subscription = value;
            });

        return () => {
            disposed = true;
            setActiveAssetData(null);
            void subscription?.unsubscribe();
        };
    }, [address, client, staticPart]);

    const coinInfo = useMemo(
        () =>
            staticPart
                ? buildCoinInfo(
                      staticPart,
                      pickRawAssetCtxForCoin(contexts, staticPart.dex, staticPart.coinIndexInUniverse),
                  )
                : null,
        [contexts, staticPart],
    );

    return { activeAssetData, coinInfo, dex: staticPart?.dex, markets, rawCoin };
}
