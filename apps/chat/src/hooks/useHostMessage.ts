import { useEffect, useRef } from 'react';

/**
 * Subscribes to one kind of host message. Only same-origin posts from the
 * parent frame count. The latest `handler` always runs, so it need not be stable.
 */
export function useHostMessage<T>(
    guard: (data: unknown) => data is T,
    handler: (data: T) => void,
    enabled = true,
): void {
    const handlerRef = useRef(handler);
    handlerRef.current = handler;

    useEffect(() => {
        if (!enabled) return;
        const listener = (event: MessageEvent) => {
            if (event.origin !== window.location.origin || event.source !== window.parent) return;
            if (guard(event.data)) handlerRef.current(event.data);
        };
        window.addEventListener('message', listener);
        return () => window.removeEventListener('message', listener);
    }, [guard, enabled]);
}
