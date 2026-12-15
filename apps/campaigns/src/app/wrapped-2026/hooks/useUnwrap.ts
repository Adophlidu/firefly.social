import { useEffect, useState } from 'react';

/**
 * Turns true `ms` after `ready`, once the loader has played its finish. Data that is ready on the first render
 * (a cached review) skips it, and so does reduced motion.
 */
export function useUnwrap(ready: boolean, ms: number) {
    const [revealed, setRevealed] = useState(ready);

    useEffect(() => {
        if (!ready || revealed) return;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const timer = setTimeout(() => setRevealed(true), reduced ? 0 : ms);
        return () => clearTimeout(timer);
    }, [ready, revealed, ms]);

    return revealed;
}
