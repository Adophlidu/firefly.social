import { isNumber } from 'lodash-es';
import { useEffect, useRef, useState } from 'react';

interface PriceTrendFlashOptions {
    durationMs?: number;
    /** Resets tracking when changed, e.g. switching token pages reuses the component instance. */
    resetKey?: string | null;
}

/**
 * Reports a value change's direction for `durationMs`, for green/red price flashes.
 * Skips the first defined value (mount, resetKey change); equal values never flash.
 */
export function usePriceTrendFlash(
    value: number | undefined,
    { durationMs = 1000, resetKey }: PriceTrendFlashOptions = {},
): 'up' | 'down' | undefined {
    const [trend, setTrend] = useState<'up' | 'down' | undefined>();
    const previousRef = useRef<number | undefined>(undefined);
    const resetKeyRef = useRef(resetKey);

    // Reset tracking on resetKey change so the new entity's first price is skipped.
    if (resetKeyRef.current !== resetKey) {
        resetKeyRef.current = resetKey;
        previousRef.current = undefined;
    }

    useEffect(() => {
        const previous = previousRef.current;
        previousRef.current = value;

        const nextTrend =
            isNumber(value) && isNumber(previous) && value !== previous
                ? value > previous
                    ? 'up'
                    : 'down'
                : undefined;
        setTrend(nextTrend);
        if (!nextTrend) return;

        const timer = setTimeout(() => setTrend(undefined), durationMs);
        // Cleanup makes the latest tick win with a fresh deadline.
        return () => clearTimeout(timer);
    }, [durationMs, value]);

    return trend;
}
