'use client';

import { usePerpsClient } from '@dimensiondev/perps-react';
import { useCallback, useEffect, useState } from 'react';

export interface PerpsRecentTrade {
    coin: string;
    side: 'B' | 'A';
    px: string;
    sz: string;
    time: number;
    hash: `0x${string}`;
    tid: number;
    users?: [maker: `0x${string}`, taker: `0x${string}`];
}

const MAX_RECENT_TRADES = 80;

export function mergePerpsRecentTrades(
    existing: PerpsRecentTrade[],
    incoming: PerpsRecentTrade[],
    maxItems = MAX_RECENT_TRADES,
): PerpsRecentTrade[] {
    if (!incoming.length) return existing;
    const byId = new Map<string, PerpsRecentTrade>();
    for (const trade of existing) {
        byId.set(`${trade.tid}-${trade.hash}`, trade);
    }

    for (const trade of incoming) {
        byId.set(`${trade.tid}-${trade.hash}`, trade);
    }

    return [...byId.values()]
        .toSorted((first, second) => second.time - first.time || second.tid - first.tid)
        .slice(0, maxItems);
}

export function usePerpsRecentTrades(coin: string, enabled: boolean) {
    const client = usePerpsClient();
    const [trades, setTrades] = useState<PerpsRecentTrade[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const [retryVersion, setRetryVersion] = useState(0);

    const retry = useCallback(() => {
        setRetryVersion((current) => current + 1);
    }, []);

    useEffect(() => {
        if (!enabled || !coin) return;

        let disposed = false;
        const controller = new AbortController();
        let subscription: { unsubscribe(): Promise<void> } | undefined;

        setTrades([]);
        setIsLoading(true);
        setError(null);

        const loadSnapshot = async () => {
            try {
                const initial = await client.info.recentTrades({ coin }, controller.signal);
                if (disposed) return;
                setTrades((current) => mergePerpsRecentTrades(current, initial));
                setIsLoading(false);
            } catch (err) {
                if (disposed || controller.signal.aborted) return;
                setError(err instanceof Error ? err : new Error(String(err)));
                setIsLoading(false);
            }
        };

        const subscribeLive = async () => {
            try {
                const sub = await client.subscriptions.trades({ coin }, (incoming) => {
                    if (disposed) return;
                    setTrades((current) => mergePerpsRecentTrades(current, incoming));
                    setIsLoading(false);
                    setError(null);
                });
                if (disposed) {
                    void sub.unsubscribe().catch(() => {});
                    return;
                }
                subscription = sub;
            } catch (err) {
                if (disposed) return;
                setError((current) => current ?? (err instanceof Error ? err : new Error(String(err))));
                setIsLoading(false);
            }
        };

        void loadSnapshot();
        void subscribeLive();

        return () => {
            disposed = true;
            controller.abort();
            if (subscription) {
                void subscription.unsubscribe().catch(() => {});
            }
        };
    }, [client, coin, enabled, retryVersion]);

    return {
        trades,
        isLoading,
        error,
        retry,
    };
}
