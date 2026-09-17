import { bom } from '@dimensiondev/utils/bom';

/** Upper bound before `requestIdleCallback` runs the task even on a busy page. */
const IDLE_TIMEOUT = 5000;
/** Stand-in delay on browsers without `requestIdleCallback` (Safari). */
const FALLBACK_DELAY = 1000;

/**
 * Run a warm-up task once the browser is idle and return a cancel function.
 * Used to preload deferred modal hosts without competing with an open
 * animation or first paint; a no-op on the server.
 */
export function runWhenIdle(task: () => void): () => void {
    const w = bom.window;
    if (!w) return () => {};

    if (typeof w.requestIdleCallback === 'function') {
        const id = w.requestIdleCallback(task, { timeout: IDLE_TIMEOUT });
        return () => w.cancelIdleCallback(id);
    }
    const id = w.setTimeout(task, FALLBACK_DELAY);
    return () => w.clearTimeout(id);
}
