import type { PerpsPageMarketChanged } from '@dimensiondev/iframe-bridge';

type Listener = (change: PerpsPageMarketChanged) => void;

const listeners = new Set<Listener>();

/** Hands the host page's current perps market to whoever is listening; only the order form does. */
export function publishPerpsPageMarket(change: PerpsPageMarketChanged) {
    listeners.forEach((listener) => listener(change));
}

export function subscribeToPerpsPageMarket(listener: Listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
