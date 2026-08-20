import { useEffect, useState } from 'react';

import { isSandboxPreviewExpired, type SandboxPreview } from '#/lib/sandboxPreview.js';
import { fetchSandboxPreviewLiveness, getCachedSandboxPreviewExpired } from '#/lib/sandboxPreviewLiveness.js';

/**
 * True once this sandbox preview is known dead. Uses `expiresAt` when the
 * tool sent one; otherwise probes the URL after the turn has settled.
 */
export function useSandboxPreviewExpired(preview: SandboxPreview | null, enabled: boolean): boolean {
    const url = preview?.url ?? null;
    const expiresAt = preview?.expiresAt ?? null;
    const [probedExpired, setProbedExpired] = useState(() => (url ? getCachedSandboxPreviewExpired(url) : false));
    const [, setExpiryTick] = useState(0);

    useEffect(() => {
        setProbedExpired(url ? getCachedSandboxPreviewExpired(url) : false);
    }, [url]);

    useEffect(() => {
        if (expiresAt === null) return;
        const remaining = expiresAt - Date.now();
        if (remaining <= 0) return;
        const timer = window.setTimeout(() => setExpiryTick((tick) => tick + 1), remaining);
        return () => window.clearTimeout(timer);
    }, [expiresAt]);

    const expiredByTime = preview !== null && isSandboxPreviewExpired(preview);
    const cachedExpired = url !== null && getCachedSandboxPreviewExpired(url);

    useEffect(() => {
        if (!enabled || !url || expiredByTime) return;
        if (getCachedSandboxPreviewExpired(url)) {
            setProbedExpired(true);
            return;
        }

        let cancelled = false;
        void fetchSandboxPreviewLiveness(url).then((status) => {
            if (!cancelled && status === 'expired') setProbedExpired(true);
        });
        return () => {
            cancelled = true;
        };
    }, [enabled, expiredByTime, url]);

    if (!preview) return false;
    return expiredByTime || cachedExpired || probedExpired;
}
