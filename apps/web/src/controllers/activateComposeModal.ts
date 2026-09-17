'use client';

import { runWhenIdle } from '#/helpers/runWhenIdle.js';
import { useWalletStackStore } from '#/store/useWalletStackStore.js';

/**
 * Mount the deferred compose host (`modals/ComposeModals.tsx`). Same contract
 * as `activateAppModals`: the chunk is preloaded before the flag flips so the
 * mount is synchronous and the pending open re-dispatched by
 * `controllers/dispatchModalEvent.ts` finds its listener right away. The
 * `'use client'` directive keeps the `import()` a lazy client-layer edge (see
 * `activateWalletStack.ts`).
 */
export async function activateComposeModal(): Promise<void> {
    if (useWalletStackStore.getState().composeModalActive) return;

    try {
        await import('#/modals/ComposeModals.js');
    } catch {
        // Ignore preload failures; the dynamic boundary will retry the load on render.
    }

    useWalletStackStore.getState().activateComposeModal();
}

/**
 * Warm the compose host once the browser is idle, so the first click on "Post"
 * finds the editor already downloaded and mounted instead of paying for the
 * chunk (~0.8 MB gzip) at that moment. Returns a cancel function for the
 * effect cleanup.
 */
export function activateComposeModalOnIdle(): () => void {
    if (useWalletStackStore.getState().composeModalActive) return () => {};
    return runWhenIdle(() => void activateComposeModal());
}
