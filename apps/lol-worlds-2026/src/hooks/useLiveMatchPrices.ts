'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import type { MarketPriceChange } from '#/services/markets/clobSocket.js';
import { ClobMarketSocket } from '#/services/markets/clobSocket.js';

/** Module-level singleton — one socket for the whole page. */
let socket: ClobMarketSocket | null = null;

function getSocket(): ClobMarketSocket {
    if (!socket) socket = new ClobMarketSocket();
    return socket;
}

const COALESCE_MS = 400;

/**
 * Live moneyline prices over the Polymarket CLOB market channel.
 * Updates are coalesced (~400 ms) into a `Record<assetId, price>` so a burst
 * of ticks causes one render, not one per message.
 */
export function useLiveMatchPrices(assetIds: string[]): Record<string, number> {
    const [state, setState] = useState<{
        key: string;
        prices: Record<string, number>;
    }>(() => ({ key: '', prices: {} }));
    /** Latest un-flushed batch — keeps the timer closure fresh without resetting it. */
    const pendingRef = useRef<Record<string, number>>({});
    const flushTimerRef = useRef<number | null>(null);

    const assetsKey = useMemo(
        () =>
            Array.from(new Set(assetIds.filter(Boolean)))
                .sort()
                .join(','),
        [assetIds],
    );
    const assets = useMemo(() => (assetsKey ? assetsKey.split(',') : []), [assetsKey]);

    useEffect(() => {
        if (!assets.length) return;
        const client = getSocket();

        const flush = () => {
            flushTimerRef.current = null;
            const pending = pendingRef.current;
            pendingRef.current = {};
            if (Object.keys(pending).length) {
                setState((prev) => ({
                    key: assetsKey,
                    prices: prev.key === assetsKey ? { ...prev.prices, ...pending } : pending,
                }));
            }
        };

        const listener = (changes: MarketPriceChange[]) => {
            for (const change of changes) {
                const price = Number.parseFloat(change.price ?? change.best_bid ?? change.best_ask ?? '');
                if (change.asset_id && Number.isFinite(price) && price >= 0) {
                    pendingRef.current[change.asset_id] = price;
                }
            }

            if (flushTimerRef.current === null) {
                flushTimerRef.current = window.setTimeout(flush, COALESCE_MS);
            }
        };

        const unsubscribe = client.subscribe(assets, listener);
        client.updateAssets(assets);

        return () => {
            unsubscribe();
            if (flushTimerRef.current !== null) {
                window.clearTimeout(flushTimerRef.current);
                flushTimerRef.current = null;
            }
        };
    }, [assetsKey, assets]);

    // Entries from a previous asset set are ignored, never returned stale.
    return state.key === assetsKey ? state.prices : {};
}
