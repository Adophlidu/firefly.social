import { type DependencyList, useEffect } from 'react';

import { type AsyncState, useAsyncFn } from '#/useAsyncFn.js';

export type { AsyncState };

/** Auto-runs `fn` when `deps` change. Errors are stored on state (Firefly's patched react-use). */
export function useAsync<Result>(fn: () => Promise<Result>, deps: DependencyList = []): AsyncState<Result> {
    const [state, callback] = useAsyncFn(fn, deps, { loading: true });

    useEffect(() => {
        try {
            // Swallow the patched useAsyncFn throw so auto-run does not become an unhandled rejection.
            void callback().catch(() => undefined);
        } catch {
            // Sync throw from callback() — matches the patched react-use useAsync.
        }
    }, [callback]);

    return state;
}
