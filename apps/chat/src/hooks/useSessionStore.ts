import type { SessionStore } from 'eve/client';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

/**
 * What `useEveAgent` does with its store, for a store the caller can replace.
 * The hook reads its session once, so moving a mounted thread to another eve
 * session would take a remount, and the thread would flash.
 */
export function useSessionStore(store: SessionStore, resume: boolean) {
    const subscribe = useCallback((callback: () => void) => store.subscribe(callback), [store]);
    const getSnapshot = () => store.snapshot;
    const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
    const [caughtUp, setCaughtUp] = useState<SessionStore | null>(null);

    useEffect(() => {
        let stop: (() => void) | undefined;
        // Deferred, so StrictMode's extra mount opens no stream.
        const timer = setTimeout(() => {
            stop = store.observe();
        }, 0);
        return () => {
            clearTimeout(timer);
            stop?.();
        };
    }, [store]);

    useEffect(() => {
        if (!resume) return;
        let active = true;
        const finish = () => {
            if (active) setCaughtUp(store);
        };
        const timer = setTimeout(() => void store.resume().then(finish, finish), 0);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [store, resume]);

    // Reads as resuming from the first render, before the effect above starts it.
    const isResumePending = resume && caughtUp !== store;
    return isResumePending && snapshot.status === 'idle' ? { ...snapshot, status: 'resuming' as const } : snapshot;
}
