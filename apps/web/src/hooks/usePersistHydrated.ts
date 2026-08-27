'use client';

import { useCallback, useSyncExternalStore } from 'react';

interface PersistApi<T> {
    hasHydrated(): boolean;
    onFinishHydration(callback: (state: T) => void): () => void;
    onHydrate(callback: (state: T) => void): () => void;
}

interface PersistedStore<T> {
    persist: PersistApi<T>;
}

export function usePersistHydrated<T>(store: PersistedStore<T>): boolean {
    const subscribe = useCallback(
        (onStoreChange: () => void) => {
            const unsubscribeHydrate = store.persist.onHydrate(() => onStoreChange());
            const unsubscribeFinishHydration = store.persist.onFinishHydration(() => onStoreChange());
            return () => {
                unsubscribeHydrate();
                unsubscribeFinishHydration();
            };
        },
        [store],
    );
    const getSnapshot = useCallback(() => store.persist.hasHydrated(), [store]);

    return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
