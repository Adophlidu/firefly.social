import { useEffect, useState } from 'react';

const BULBS = 12;
const STEP_MS = 120;

/** How many bulbs of the cover light string are on: one every 120ms while `active`, up to all 12. */
export function useLitBulbs(active: boolean, done: boolean) {
    const [lit, setLit] = useState(0);

    useEffect(() => {
        if (!active || done) return;
        const timer = setInterval(() => setLit((value) => Math.min(value + 1, BULBS)), STEP_MS);
        return () => clearInterval(timer);
    }, [active, done]);

    return done ? BULBS : lit;
}
