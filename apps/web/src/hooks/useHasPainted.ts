'use client';

import { useEffect, useState } from 'react';

/**
 * False on the first paint after mount, true from the next frame on. An element rendered in its
 * "from" state while this is false then transitions to its "to" state, so a freshly mounted
 * element animates in (Tailwind 3 has no `@starting-style` variant).
 */
export function useHasPainted() {
    const [hasPainted, setHasPainted] = useState(false);

    useEffect(() => {
        // Two frames: the first lets the browser commit the "from" styles before they change.
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => setHasPainted(true));
        });
        return () => cancelAnimationFrame(frame);
    }, []);

    return hasPainted;
}
