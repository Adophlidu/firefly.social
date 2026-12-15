import { useEffect, useState } from 'react';

/** Lets the 12th bulb show before the cover fills in. */
const PAUSE_MS = 200;

/**
 * Turns true once the data is in and the light string is fully lit. Data that is ready on the first render (a cached
 * review) shows the deck straight away, with no loader.
 */
export function useReveal(dataReady: boolean, allLit: boolean) {
    const [revealed, setRevealed] = useState(dataReady);

    useEffect(() => {
        if (revealed || !dataReady || !allLit) return;
        const timer = setTimeout(() => setRevealed(true), PAUSE_MS);
        return () => clearTimeout(timer);
    }, [revealed, dataReady, allLit]);

    return revealed;
}
