import { getLastUserPromptClosedAt, waitForOpenUserPrompts } from '#/services/userPrompts.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

const DEFAULT_TIMEOUT = 15_000;

/**
 * Resolves once the metrics sync that `addAccount` starts after a login has released
 * `isSyncingMetrics`, or after `timeout` so a sync that never reports back cannot strand
 * the caller. Resolves at once when no sync is running.
 *
 * The timeout only counts time the sync spends working: while it waits on the user (the
 * "sync accounts" confirmation, the password prompt) the clock stops, and it starts over
 * when they answer.
 */
export function waitForMetricsSynced(timeout = DEFAULT_TIMEOUT): Promise<void> {
    if (!useGlobalState.getState().isSyncingMetrics) return Promise.resolve();

    return new Promise((resolve) => {
        let settled = false;
        let timer: ReturnType<typeof setTimeout>;

        // Only ever called asynchronously, after the bindings below exist.
        function done() {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            unsubscribe();
            resolve();
        }

        function arm(ms: number) {
            timer = setTimeout(() => {
                const prompts = waitForOpenUserPrompts();
                if (prompts) {
                    void prompts.then(() => {
                        if (!settled) arm(timeout);
                    });
                    return;
                }
                // a prompt that closed during this window restarted the clock
                const remaining = getLastUserPromptClosedAt() + timeout - Date.now();
                if (remaining > 0) arm(remaining);
                else done();
            }, ms);
        }

        const unsubscribe = useGlobalState.subscribe((state) => {
            if (!state.isSyncingMetrics) done();
        });
        arm(timeout);
    });
}
