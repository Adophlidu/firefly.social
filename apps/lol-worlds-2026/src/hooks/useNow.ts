import { useEffect, useState } from 'react';

/**
 * Returns `Date.now()`, refreshed every `intervalMs`. Mirrors the `useCountdown`
 * 1s-tick pattern: the interval starts after mount and `now` is only consumed
 * once client-side data (e.g. activity info) has resolved, so it is safe under
 * SSR. Drives clock-boundary re-evaluation (e.g. activity status promotion).
 */
export function useNow(intervalMs = 1000): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), intervalMs);
        return () => window.clearInterval(id);
    }, [intervalMs]);

    return now;
}
