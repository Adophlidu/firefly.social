const STORAGE_KEY = 'firefly-chat:usage-warning';

/** Used-percent marks that each warn once; they tighten toward 100% so the warnings come faster near the end. */
export const USAGE_WARNING_THRESHOLDS = [50, 70, 80, 85, 90, 93, 95, 97, 98, 99] as const;

function resolveStorage(storage?: Storage): Storage | null {
    if (storage) return storage;

    try {
        return typeof window === 'undefined' ? null : window.localStorage;
    } catch {
        // Storage access can throw (private browsing, blocked site data).
        return null;
    }
}

/** The highest threshold `usedPercent` has reached, or `null` below the first one. */
export function resolveUsageWarningThreshold(usedPercent: number): number | null {
    let reached: number | null = null;
    for (const threshold of USAGE_WARNING_THRESHOLDS) {
        if (usedPercent >= threshold) reached = threshold;
    }
    return reached;
}

// Stands in when storage is unavailable, so warnings still fire once per page.
let memoryWarned: string | null = null;

/**
 * Whether this usage report crosses a threshold not warned about yet, remembered across reloads.
 * Usage that drops (a redeem) lowers the mark, so the thresholds above it warn again.
 */
export function takeUsageWarning(usedPercent: number, storage?: Storage): boolean {
    const store = resolveStorage(storage);
    const write = (value: string | null) => {
        memoryWarned = value;
        try {
            if (value === null) store?.removeItem(STORAGE_KEY);
            else store?.setItem(STORAGE_KEY, value);
        } catch {
            // Keep the in-memory mark.
        }
    };
    let stored = memoryWarned;
    try {
        if (store) stored = store.getItem(STORAGE_KEY);
    } catch {
        // Fall back to the in-memory mark.
    }

    const threshold = resolveUsageWarningThreshold(usedPercent);
    if (threshold === null) {
        if (stored !== null) write(null);
        return false;
    }
    const warned = stored === null ? null : Number(stored);
    if (threshold === warned) return false;
    write(String(threshold));
    return warned === null || Number.isNaN(warned) || threshold > warned;
}
