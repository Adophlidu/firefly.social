import { type RefObject, useEffect, useRef } from 'react';

export function useOnClickOutside<T extends HTMLElement>(
    ref: RefObject<T | null>,
    handler: (event: MouseEvent) => void,
) {
    const handlerRef = useRef(handler);
    handlerRef.current = handler;

    useEffect(() => {
        const listener = (event: MouseEvent) => {
            const target = event.target;
            if (!(target instanceof Node) || !target.isConnected) return;
            if (ref.current && !ref.current.contains(target)) {
                handlerRef.current(event);
            }
        };

        window.addEventListener('mousedown', listener);
        return () => window.removeEventListener('mousedown', listener);
    }, [ref]);
}
