import { useEffect, useState } from 'react';

const BULBS = 12;
const STEP_MS = 120;

/**
 * How many bulbs of the cover light string are on: one every 120ms while `active`, always up to all 12 even when the
 * review comes back sooner. Reduced motion lights them all at once.
 */
export function useLitBulbs(active: boolean) {
    const [lit, setLit] = useState(0);

    useEffect(() => {
        if (!active) return;
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            setLit(BULBS);
            return;
        }
        const timer = setInterval(
            () =>
                setLit((value) => {
                    if (value + 1 >= BULBS) clearInterval(timer);
                    return Math.min(value + 1, BULBS);
                }),
            STEP_MS,
        );
        return () => clearInterval(timer);
    }, [active]);

    return { lit, allLit: lit === BULBS };
}
