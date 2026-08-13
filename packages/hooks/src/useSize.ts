import { type RefObject, useEffect, useState } from 'react';

export interface ElementSize {
    width: number;
    height: number;
}

const EMPTY_SIZE: ElementSize = { width: 0, height: 0 };

export function useSize<T extends HTMLElement>(ref: RefObject<T | null>): ElementSize {
    const [size, setSize] = useState(EMPTY_SIZE);

    useEffect(() => {
        const node = ref.current;
        if (!node) return;

        const update = () => {
            // offset* includes padding and border (layout size), unlike contentRect.
            const next = { width: node.offsetWidth, height: node.offsetHeight };
            setSize((prev) => (prev.width === next.width && prev.height === next.height ? prev : next));
        };
        update();

        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(update);
        observer.observe(node);
        return () => observer.disconnect();
    }, [ref]);

    return size;
}
