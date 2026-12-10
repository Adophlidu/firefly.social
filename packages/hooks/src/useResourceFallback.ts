import {
    reportResourceFailure,
    type ResourceFailureOptions,
    shouldSkipResource,
} from '@dimensiondev/utils/resourceFailureTracker';
import { useState } from 'react';

const MAX_LOADED_RESOURCES = 1000;
const loadedResources = new Set<string>();

function markResourceLoaded(src: string): void {
    loadedResources.delete(src);
    loadedResources.add(src);

    if (loadedResources.size <= MAX_LOADED_RESOURCES) return;

    const oldestSrc = loadedResources.values().next().value;
    if (oldestSrc) loadedResources.delete(oldestSrc);
}

export interface UseResourceFallbackResult {
    /** Current URL to load, or undefined when the chain is exhausted. */
    src: string | undefined;
    /** True when no candidate is left — show a placeholder. */
    failed: boolean;
    /** True until the current src loads or errors. */
    loading: boolean;
    onError: () => void;
    onLoad: () => void;
}

/**
 * Drives an ordered fallback chain (e.g. [optimized, raw, default]) for any URL
 * loader: skips flooding/known-bad hosts, advances on error, caps retries.
 */
export function useResourceFallback(
    candidates: ReadonlyArray<string | undefined>,
    { hostBreaker = true }: ResourceFailureOptions = {},
): UseResourceFallbackResult {
    const sources: string[] = [];
    const seen = new Set<string>();
    for (const candidate of candidates) {
        if (!candidate || seen.has(candidate)) continue;
        seen.add(candidate);
        sources.push(candidate);
    }

    const key = sources.join('|');

    // Reset the cursor when the candidate list changes.
    const [cursor, setCursor] = useState({ key, errorIndex: 0 });
    if (cursor.key !== key) setCursor({ key, errorIndex: 0 });
    const errorIndex = cursor.key === key ? cursor.errorIndex : 0;

    // Skip hosts that are flooding or already failed.
    let index = Math.min(errorIndex, sources.length);
    while (index < sources.length && shouldSkipResource(sources[index], { hostBreaker })) {
        index += 1;
    }

    const src = sources[index];
    const failed = !src;

    const [loadedSrc, setLoadedSrc] = useState<string>();
    const loading = !!src && loadedSrc !== src && !loadedResources.has(src);

    return {
        src,
        failed,
        loading,
        onError: () => {
            if (src) loadedResources.delete(src);
            reportResourceFailure(src, { hostBreaker });
            setLoadedSrc(undefined);
            setCursor({ key, errorIndex: Math.min(index + 1, sources.length) });
        },
        onLoad: () => {
            if (!src) return;
            markResourceLoaded(src);
            setLoadedSrc(src);
        },
    };
}
