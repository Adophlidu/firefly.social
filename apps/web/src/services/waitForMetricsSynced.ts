import { useGlobalState } from '#/store/useGlobalStore.js';

const DEFAULT_TIMEOUT = 15_000;

/**
 * Resolves once the metrics sync that `addAccount` starts after a login has released
 * `isSyncingMetrics`, or after `timeout` so a sync that never reports back cannot strand
 * the caller. Resolves at once when no sync is running.
 */
export function waitForMetricsSynced(timeout = DEFAULT_TIMEOUT): Promise<void> {
    if (!useGlobalState.getState().isSyncingMetrics) return Promise.resolve();

    return new Promise((resolve) => {
        // Only ever called asynchronously, after both bindings below exist.
        function done() {
            clearTimeout(timer);
            unsubscribe();
            resolve();
        }

        const unsubscribe = useGlobalState.subscribe((state) => {
            if (!state.isSyncingMetrics) done();
        });
        const timer = setTimeout(done, timeout);
    });
}
