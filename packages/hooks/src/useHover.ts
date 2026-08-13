import { type RefObject, useEffect, useState } from 'react';

export function useHover<T extends HTMLElement>(elementRef: RefObject<T | null>): boolean {
    const [hovered, setHovered] = useState(false);

    useEffect(() => {
        const element = elementRef.current;
        if (!element) return;

        const onEnter = () => setHovered(true);
        const onLeave = () => setHovered(false);

        element.addEventListener('mouseenter', onEnter);
        element.addEventListener('mouseleave', onLeave);
        return () => {
            element.removeEventListener('mouseenter', onEnter);
            element.removeEventListener('mouseleave', onLeave);
        };
    }, [elementRef]);

    return hovered;
}
