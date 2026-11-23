import { useEffect, useState } from 'react';

/**
 * Returns `Date.now()`, refreshed every `intervalMs`. Safe under SSR as long as `now` is only
 * consumed once client-side data has resolved. Drives clock-boundary re-evaluation (e.g.
 * activity status promotion).
 */
export function useNow(intervalMs = 1000): number {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        const id = window.setInterval(() => setNow(Date.now()), intervalMs);
        return () => window.clearInterval(id);
    }, [intervalMs]);

    return now;
}
