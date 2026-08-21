import { isServer } from '@tanstack/react-query';

/**
 * Races a load against a deadline. The load receives the deadline's abort
 * signal and may ignore it: a timed-out load that keeps running in the
 * background can still warm an inner cache, while the caller proceeds with
 * a fallback.
 */
export interface DeadlineMet<T> {
    done: true;
    value: T;
}

export interface DeadlineMissed {
    done: false;
}

export type DeadlineResult<T> = DeadlineMet<T> | DeadlineMissed;

/**
 * Server-side page-data deadline (FW-8112): `generateMetadata` and page data
 * awaits block the first byte, and the global server fetch cap is 15s — a slow
 * upstream (e.g. the X API through /api/twitter/*) stalls the whole HTML
 * response. Capping the wait at 2s degrades the page to client-side resolution
 * instead (Vercel TTFB "poor" starts at 1.8s).
 */
export const SERVER_PAGE_DATA_DEADLINE_MS = 2_000;

export async function withDeadline<T>(
    load: (signal: AbortSignal) => Promise<T>,
    deadlineMs: number,
): Promise<DeadlineResult<T>> {
    const signal = AbortSignal.timeout(deadlineMs);

    return Promise.race([
        load(signal).then((value): DeadlineMet<T> => ({ done: true, value })),
        new Promise<DeadlineMissed>((resolve) => {
            signal.addEventListener('abort', () => resolve({ done: false }), { once: true });
        }),
    ]);
}

/**
 * Server page-data deadline (FW-8112): a plain await on the client, capped at
 * {@link SERVER_PAGE_DATA_DEADLINE_MS} on the server. Timeout fallbacks differ
 * per call site, so the result is returned rather than swallowed.
 */
export async function withServerDeadline<T>(load: () => Promise<T>): Promise<DeadlineResult<T>> {
    if (!isServer) return { done: true, value: await load() };
    return withDeadline(load, SERVER_PAGE_DATA_DEADLINE_MS);
}
