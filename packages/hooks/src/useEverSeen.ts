import { type RefObject, useEffect, useRef, useState } from 'react';

export function useEverSeen<E extends HTMLElement>(
    options: IntersectionObserverInit = {},
): [boolean, RefObject<E | null>] {
    const ref = useRef<E>(null);
    const [seen, setSeen] = useState(false);
    const { threshold, root, rootMargin } = options;

    useEffect(() => {
        if (seen) return;
        const node = ref.current;
        if (!node) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry?.isIntersecting) setSeen(true);
            },
            { threshold, root, rootMargin },
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [seen, threshold, root, rootMargin]);

    return [seen, ref];
}
