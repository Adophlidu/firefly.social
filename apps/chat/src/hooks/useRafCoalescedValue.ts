import { useEffect, useRef, useState } from 'react';

/**
 * During a high-frequency update burst (LLM streaming), return the value at
 * most once per animation frame. The first paint of a burst is immediate so
 * the user message / first token is not delayed a frame; later updates
 * coalesce. When `active` is false the latest value is returned as-is.
 *
 * Commits on the animation frame as an urgent update — streaming tokens are
 * the UI, not background work. `startTransition` would let React delay the
 * paint and the reply would land in irregular chunks.
 */
export function useRafCoalescedValue<T>(value: T, active: boolean): T {
    const [coalesced, setCoalesced] = useState(value);
    const pendingRef = useRef(value);
    const frameRef = useRef<number | null>(null);
    const hasPaintedRef = useRef(false);

    pendingRef.current = value;

    useEffect(() => {
        if (!active) {
            if (frameRef.current !== null) {
                cancelAnimationFrame(frameRef.current);
                frameRef.current = null;
            }
            hasPaintedRef.current = false;
            setCoalesced(value);
            return;
        }

        if (frameRef.current !== null) return;
        frameRef.current = requestAnimationFrame(() => {
            frameRef.current = null;
            hasPaintedRef.current = true;
            setCoalesced(pendingRef.current);
        });
    }, [value, active]);

    useEffect(
        () => () => {
            if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
        },
        [],
    );

    if (!active) return value;
    if (!hasPaintedRef.current) return value;
    return coalesced;
}
