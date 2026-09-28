import { useEffect, useRef, useState } from 'react';

const MIN_SCALE = 0.5;

/**
 * Scales the referenced element down when its content overflows the parent, so
 * long amounts shrink proportionally instead of clipping (FW-8181).
 */
export function useShrinkToFit<T extends HTMLElement>(enabled = true) {
    const ref = useRef<T | null>(null);
    const [scale, setScale] = useState(1);

    useEffect(() => {
        const element = ref.current;
        const parent = element?.parentElement;
        if (!element || !parent || !enabled) return;

        const measure = () => {
            const overflow = element.scrollWidth - parent.clientWidth;
            setScale(
                overflow > 0 && element.scrollWidth > 0
                    ? Math.max(MIN_SCALE, parent.clientWidth / element.scrollWidth)
                    : 1,
            );
        };

        const observer = new ResizeObserver(measure);
        observer.observe(element);
        observer.observe(parent);
        return () => observer.disconnect();
    }, [enabled]);

    return { ref, scale };
}
