import {
    buildProcessedOrderBook,
    type PerpsL2BookProcessedLevels,
    resolveL2BookStepParam,
    sliceOrderBookLevels,
} from '@dimensiondev/perps-core';
import { usePerpsClient } from '@dimensiondev/perps-react';
import { useEffect, useMemo, useState } from 'react';

export function getPerpsOrderBookSubscriptionParams(stepIndex: number) {
    return stepIndex === 0 ? {} : resolveL2BookStepParam(stepIndex);
}

export function usePerpsOrderBook(coin: string, stepIndex: number, maxRows: number) {
    const client = usePerpsClient();
    const [book, setBook] = useState<PerpsL2BookProcessedLevels | null>(null);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        setError(null);
        let disposed = false;
        let subscription: { unsubscribe(): Promise<void> } | undefined;

        client.subscriptions
            .l2Book({ coin, ...getPerpsOrderBookSubscriptionParams(stepIndex) }, (event) => {
                if (!disposed) setBook(buildProcessedOrderBook(event));
            })
            .then((nextSubscription) => {
                if (disposed) {
                    void nextSubscription.unsubscribe();
                } else {
                    subscription = nextSubscription;
                }
            })
            .catch((cause: unknown) => {
                if (!disposed) {
                    setError(cause instanceof Error ? cause : new Error('Failed to subscribe to the order book'));
                }
            });

        return () => {
            disposed = true;
            void subscription?.unsubscribe();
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
