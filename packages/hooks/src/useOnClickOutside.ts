import { useEffect, useRef } from 'react';

/** Structural, so a `useRef` of any element satisfies it. */
export interface ClickOutsideRef {
    readonly current: Node | null;
}

/** Normalizes the one-or-many argument, for callers that merge their own refs into the list. */
export function toClickOutsideRefs(ref: ClickOutsideRef | readonly ClickOutsideRef[]): readonly ClickOutsideRef[] {
    // `Array.isArray` does not narrow `readonly T[]` away from `T` under tsgo.
    if ('current' in ref) return [ref];
    return ref;
}

function isNodeLike(value: EventTarget | null): value is Node {
    return typeof value === 'object' && value !== null && 'nodeType' in value;
}

function getEventNode(event: Event): Node | null {
    if (typeof event.composedPath === 'function') {
        for (const entry of event.composedPath()) {
            if (isNodeLike(entry)) return entry;
        }
    }
    if (isNodeLike(event.target)) return event.target;
    if (event instanceof MouseEvent) {
        return document.elementFromPoint(event.clientX, event.clientY);
    }
    return null;
}

export function useOnClickOutside(
    ref: ClickOutsideRef | readonly ClickOutsideRef[],
    handler: (event: MouseEvent) => void,
) {
    const handlerRef = useRef(handler);
    handlerRef.current = handler;
    const refsRef = useRef(ref);
    refsRef.current = ref;

    // refsRef always holds the latest ref/array, so an inline `[a, b]` from
    // the caller does not re-subscribe on every render.
    useEffect(() => {
        const listener = (event: MouseEvent) => {
            const target = getEventNode(event);
            if (!target?.isConnected) return;

            const nodes = toClickOutsideRefs(refsRef.current)
                .map((item) => item.current)
                .filter((node) => node !== null);
            if (nodes.length === 0) return;
            if (nodes.some((node) => node.contains(target))) return;
            handlerRef.current(event);
        };

        // Capture on document: window-targeted synthetic mousedowns (wallet iframes)
        // often have a null target and would be skipped; page clicks still have a
        // path through document. Capture fires before stopPropagation() on descendants.
        document.addEventListener('mousedown', listener, true);
        return () => document.removeEventListener('mousedown', listener, true);
    }, []);
}
