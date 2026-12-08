import {
    buildProcessedOrderBook,
    createLatestRafThrottle,
    type PerpsL2BookEvent,
    type PerpsL2BookProcessedLevels,
    resolveL2BookStepParam,
    sliceOrderBookLevels,
} from '@dimensiondev/perps-core';
import { usePerpsClient } from '@dimensiondev/perps-react';
import { useEffect, useMemo, useState } from 'react';

import { FastL2Book, type FastL2Frame } from '#/components/Perps/fastL2Book.js';
import { createVisibleDelivery } from '#/helpers/createVisibleDelivery.js';

const FAST_L2_SNAPSHOT_TIMEOUT_MS = 3000;
const FAST_L2_RETRY_DELAYS_MS = [0, 1000, 3000] as const;

export function getPerpsOrderBookSubscriptionParams(stepIndex: number) {
    return stepIndex === 0 ? {} : resolveL2BookStepParam(stepIndex);
}

export function getFastL2SubscriptionParams(coin: string, stepIndex: number) {
    const aggregation = getPerpsOrderBookSubscriptionParams(stepIndex);
    const nSigFigs = 'nSigFigs' in aggregation ? aggregation.nSigFigs : undefined;
    const mantissa = 'mantissa' in aggregation ? aggregation.mantissa : undefined;
    return {
        type: 'l2',
        c: coin,
        ...(nSigFigs === undefined ? {} : { s: nSigFigs }),
        ...(mantissa === undefined ? {} : { m: mantissa }),
    };
}

export function usePerpsOrderBook(coin: string, stepIndex: number, maxRows: number) {
    const client = usePerpsClient();
    const [book, setBook] = useState<PerpsL2BookProcessedLevels | null>(null);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        setBook(null);
        setError(null);
        let disposed = false;
        let recovering = false;
        let generation = 0;
        let retryTimer: ReturnType<typeof setTimeout> | undefined;
        let snapshotTimer: ReturnType<typeof setTimeout> | undefined;
        let fastSubscription: { unsubscribe(): Promise<void>; failureSignal: AbortSignal } | undefined;
        let standardSubscription: { unsubscribe(): Promise<void> } | undefined;

        const publisher = createLatestRafThrottle<PerpsL2BookEvent>((event) => {
            if (!disposed) setBook(buildProcessedOrderBook(event));
        });
        // Frames are incremental, so the book keeps applying them while hidden; only rendering waits.
        const delivery = createVisibleDelivery<PerpsL2BookEvent>((event) => publisher.schedule(event));
        const clearTimers = () => {
            if (retryTimer) clearTimeout(retryTimer);
            if (snapshotTimer) clearTimeout(snapshotTimer);
            retryTimer = undefined;
            snapshotTimer = undefined;
        };
        const unsubscribeFast = async () => {
            const subscription = fastSubscription;
            fastSubscription = undefined;
            if (subscription) await subscription.unsubscribe().catch(() => undefined);
        };

        const subscribeStandard = async () => {
            if (disposed || standardSubscription) return;

            try {
                const subscription = await client.subscriptions.l2Book(
                    { coin, ...getPerpsOrderBookSubscriptionParams(stepIndex) },
                    (event) => delivery.push(event),
                );
                if (disposed) {
                    await subscription.unsubscribe().catch(() => undefined);
                } else {
                    standardSubscription = subscription;
                }
            } catch (cause: unknown) {
                if (!disposed) {
                    setError(cause instanceof Error ? cause : new Error('Failed to subscribe to the order book'));
                }
            }
        };

        const subscribeFast = async (attempt: number, attemptGeneration: number): Promise<void> => {
            const fastBook = new FastL2Book(coin);
            try {
                // Hyperliquid Fast L2 uses compact parameter names and emits snapshots plus incremental frames.
                const subscription = await client.subscriptions.config_.transport.subscribe<FastL2Frame>(
                    'l2',
                    getFastL2SubscriptionParams(coin, stepIndex),
                    (event) => {
                        if (disposed || attemptGeneration !== generation) return;

                        try {
                            const nextBook = fastBook.apply(event.detail);
                            if (!nextBook) return;
                            if (fastBook.hasSnapshot && snapshotTimer) {
                                clearTimeout(snapshotTimer);
                                snapshotTimer = undefined;
                            }
                            delivery.push(nextBook);
                        } catch {
                            void recoverFast(attempt, attemptGeneration);
                        }
                    },
                );
                if (disposed || attemptGeneration !== generation) {
                    await subscription.unsubscribe().catch(() => undefined);
                    return;
                }
                fastSubscription = subscription;
                subscription.failureSignal.addEventListener(
                    'abort',
                    () => void recoverFast(attempt, attemptGeneration),
                    { once: true },
                );
                if (!fastBook.hasSnapshot) {
                    snapshotTimer = setTimeout(
                        () => void recoverFast(attempt, attemptGeneration),
                        FAST_L2_SNAPSHOT_TIMEOUT_MS,
                    );
                }
            } catch {
                await recoverFast(attempt, attemptGeneration);
            }
        };

        const recoverFast = async (attempt: number, attemptGeneration: number): Promise<void> => {
            if (disposed || recovering || attemptGeneration !== generation) return;
            recovering = true;
            clearTimers();
            generation += 1;
            await unsubscribeFast();

            const nextAttempt = attempt + 1;
            if (nextAttempt >= FAST_L2_RETRY_DELAYS_MS.length) {
                recovering = false;
                await subscribeStandard();
                return;
            }

            const nextGeneration = generation;
            retryTimer = setTimeout(() => {
                retryTimer = undefined;
                recovering = false;
                if (!disposed && nextGeneration === generation) void subscribeFast(nextAttempt, nextGeneration);
            }, FAST_L2_RETRY_DELAYS_MS[nextAttempt]);
        };

        void subscribeFast(0, generation);

        return () => {
            disposed = true;
            generation += 1;
            clearTimers();
            delivery.dispose();
            publisher.dispose();
            void unsubscribeFast();
            void standardSubscription?.unsubscribe();
        };
    }, [client, coin, stepIndex]);

    return useMemo(() => {
        const current = book?.coin === coin ? book : null;
        return {
            book: current,
            levels: sliceOrderBookLevels(current, maxRows, false),
            error,
            isLoading: Boolean(coin) && !current && !error,
        };
    }, [book, coin, error, maxRows]);
}
