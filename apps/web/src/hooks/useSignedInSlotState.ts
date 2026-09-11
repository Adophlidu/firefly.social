'use client';

import { usePersistedProfilesReady } from '#/hooks/usePersistedProfilesReady.js';

export type SignedInSlotState = 'signed-in' | 'pending' | 'signed-out';

/**
 * Decides how a signed-in-only piece of the shell should render.
 *
 * The session lives in persisted stores that only rehydrate after mount, so the server and the
 * first client render must agree on `pending` — otherwise the markup they produce differs and the
 * layout jumps as soon as React takes over. `usePersistedProfilesReady` is exactly that signal:
 * its `useSyncExternalStore` server snapshot is `false`, so SSR and the hydration render agree
 * without a separate mounted flag, and it only reports ready once every profile store has left its
 * init phase.
 *
 * It is deliberately narrower than `useAsyncStatusAll`, which also flips for the login modal and
 * the third-party store: those made every slot pop back to `pending` in the middle of a login flow
 * a signed-out visitor had started, long after hydration had settled.
 */
export function useSignedInSlotState(signedIn: boolean): SignedInSlotState {
    const ready = usePersistedProfilesReady();

    if (!ready) return 'pending';
    return signedIn ? 'signed-in' : 'signed-out';
}
