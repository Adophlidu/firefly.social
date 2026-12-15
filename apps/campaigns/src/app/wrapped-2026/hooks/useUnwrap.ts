import { useEffect, useState } from 'react';

/** Length of the close-tie-pop sequence in `.gift-loader.done`. */
const UNWRAP_MS = 1600;

/**
 * Turns true once the gift loader has played its unwrap after `ready`. Data that is ready on the first render
 * (a cached review) skips it, and so does reduced motion.
 */
export function useUnwrap(ready: boolean) {
    const [revealed, setRevealed] = useState(ready);

    useEffect(() => {
        if (!ready || revealed) return;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const timer = setTimeout(() => setRevealed(true), reduced ? 0 : UNWRAP_MS);
        return () => clearTimeout(timer);
    }, [ready, revealed]);

    return revealed;
}
