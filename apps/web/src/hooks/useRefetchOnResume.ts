'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

// Equals the global default staleTime (60s, see configs/queryClient.ts) — only refetch once data is
// genuinely stale, so casual tab-hopping (< 60s) does not churn the active queries.
const RESUME_THRESHOLD = 60_000;

/**
 * Refresh host data when the user returns to a backgrounded/sleeping tab or regains connectivity.
 *
 * The QueryClient default is `refetchOnWindowFocus: false` (configs/queryClient.ts), so without
 * this nothing auto-refreshes after the device sleeps or the tab is backgrounded — the user must
 * refresh manually. This restores sensible resume behavior:
 *
 *  - `visibilitychange`: if the tab was hidden for ≥ RESUME_THRESHOLD, invalidate active queries.
 *    `refetchType: 'active'` only touches queries with mounted observers (the feed on screen);
 *    infinite queries refetch only their first page (no pagination reset), and a background
 *    refetch does not re-suspend `useSuspenseInfiniteQuery`.
 *  - `online`: invalidate once after reconnecting, but only if we actually went offline first —
 *    gating on a prior offline event avoids a spurious fire on initial load.
 *
 * `hiddenAtRef` is reset on every transition to visible, so a later `focus` (window click) past
 * the threshold cannot re-trigger the same resume — only a fresh hide→visible cycle re-arms it.
 */
export function useRefetchOnResume() {
    const queryClient = useQueryClient();
    const hiddenAtRef = useRef(0);
    const wasOfflineRef = useRef(false);

    useEffect(() => {
        const invalidateActive = () => {
            void queryClient.invalidateQueries({ refetchType: 'active' });
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'hidden') {
                hiddenAtRef.current = Date.now();
                return;
            }
            if (document.visibilityState !== 'visible') return;

            const hiddenAt = hiddenAtRef.current;
            hiddenAtRef.current = 0;
            if (hiddenAt && Date.now() - hiddenAt >= RESUME_THRESHOLD) {
                invalidateActive();
            }
        };

        const handleOffline = () => {
            wasOfflineRef.current = true;
        };

        const handleOnline = () => {
            if (!wasOfflineRef.current) return;
            wasOfflineRef.current = false;
            invalidateActive();
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('offline', handleOffline);
        window.addEventListener('online', handleOnline);

        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('offline', handleOffline);
            window.removeEventListener('online', handleOnline);
        };
    }, [queryClient]);
}

/** Mounts `useRefetchOnResume` once inside the QueryClientProvider. Renders nothing. */
export function RefetchOnResume() {
    useRefetchOnResume();
    return null;
}
