'use client';

import { runWhenIdle } from '#/helpers/runWhenIdle.js';
import { useWalletStackStore } from '#/store/useWalletStackStore.js';

/**
 * Mount the deferred `AppModals` cluster (compose, tips, red packet, collect,
 * token selector, ...). The chunk is preloaded before the flag flips so the
 * mount is synchronous and the pending modal open (re-dispatched by
 * `controllers/dispatchModalEvent.ts`) finds its listener right away.
 *
 * `'use client'` keeps this module out of the RSC layer (it is reachable from
 * server components via `dispatchModalEvent`); otherwise the `import()` below
 * registers `AppModals` as a page client reference and Turbopack merges its
 * chunks into every page's eager chunk group. See `activateWalletStack.ts`.
 */
export async function activateAppModals(): Promise<void> {
    if (useWalletStackStore.getState().appModalsActive) return;

    try {
        await import('#/modals/AppModals.js');
    } catch {
        // Ignore preload failures; the dynamic boundary will retry the load on render.
    }

    useWalletStackStore.getState().activateAppModals();
}

/**
 * Warm the cluster once the browser is idle. The composer calls this when it
 * opens: the schedule / red packet / post restriction modals it reaches live
 * here, and scheduling on idle keeps the chunk execution and the 19 mounts
 * off the composer's 300 ms open animation.
 */
export function activateAppModalsOnIdle(): void {
    if (useWalletStackStore.getState().appModalsActive) return;
    runWhenIdle(() => void activateAppModals());
}
