import { useCallback, useEffect, useRef, useState } from 'react';

import { type Artifact, listArtifacts } from '#/lib/artifacts.js';

const SEARCH_DEBOUNCE_MS = 300;

interface ArtifactsState {
    /** Undefined until the first page for the current query lands. */
    items: Artifact[] | undefined;
    nextCursor: string | undefined;
    error: boolean;
    isLoadingMore: boolean;
}

const INITIAL_STATE: ArtifactsState = { items: undefined, nextCursor: undefined, error: false, isLoadingMore: false };

/** The caller's library, filtered by a title search, one cursor page at a time. */
export function useArtifacts({ enabled, query }: { enabled: boolean; query: string }) {
    const [state, setState] = useState<ArtifactsState>(INITIAL_STATE);
    const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
    // Bumped by Retry to re-run the load effect.
    const [attempt, setAttempt] = useState(0);
    // Guards a slow page from an earlier query landing over the current one.
    const generationRef = useRef(0);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), SEARCH_DEBOUNCE_MS);
        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        if (!enabled) return;
        const generation = (generationRef.current += 1);
        setState(INITIAL_STATE);
        listArtifacts({ q: debouncedQuery || undefined })
            .then(({ artifacts, nextCursor }) => {
                if (generation !== generationRef.current) return;
                setState((current) => {
                    // An upload can land while this page is in flight. Keep it;
                    // replacing the list would hide it until the next reload.
                    const loaded = new Set(artifacts.map((item) => item.artifactId));
                    const arrivedDuringLoad = (current.items ?? []).filter((item) => !loaded.has(item.artifactId));
                    return {
                        items: [...arrivedDuringLoad, ...artifacts],
                        nextCursor,
                        error: false,
                        isLoadingMore: false,
                    };
                });
            })
            .catch(() => {
                if (generation !== generationRef.current) return;
                setState((current) =>
                    // An upload can finish before this page fails. Keep it instead of
                    // replacing the screen with the load error.
                    current.items?.length
                        ? { ...current, error: false, isLoadingMore: false }
                        : { ...INITIAL_STATE, error: true },
                );
            });
    }, [enabled, debouncedQuery, attempt]);

    const loadMore = useCallback((): Promise<'loaded' | 'error' | 'skip'> => {
        if (!state.nextCursor || state.isLoadingMore) return Promise.resolve('skip');
        const generation = generationRef.current;
        const cursor = state.nextCursor;
        setState((current) => ({ ...current, isLoadingMore: true }));
        return listArtifacts({ q: debouncedQuery || undefined, cursor })
            .then(({ artifacts, nextCursor }) => {
                if (generation !== generationRef.current) return 'skip' as const;
                setState((current) => {
                    // An upload since the first page shifts the offset cursor; skip rows already shown.
                    const seen = new Set(current.items?.map((item) => item.artifactId));
                    const fresh = artifacts.filter((item) => !seen.has(item.artifactId));
                    return {
                        ...current,
                        items: [...(current.items ?? []), ...fresh],
                        nextCursor,
                        isLoadingMore: false,
                    };
                });
                return 'loaded' as const;
            })
            .catch(() => {
                // Keep the rows on screen; scrolling again retries.
                if (generation === generationRef.current) {
                    setState((current) => ({ ...current, isLoadingMore: false }));
                }
                return 'error' as const;
            });
    }, [debouncedQuery, state.nextCursor, state.isLoadingMore]);

    const retry = useCallback(() => setAttempt((n) => n + 1), []);

    /** Puts a new or renamed artifact at the top, where the server's last-updated order has it. */
    const upsert = useCallback((artifact: Artifact) => {
        setState((current) => ({
            ...current,
            error: false,
            items: [artifact, ...(current.items ?? []).filter((item) => item.artifactId !== artifact.artifactId)],
        }));
    }, []);

    const remove = useCallback((artifactId: string) => {
        setState((current) => ({
            ...current,
            items: current.items?.filter((item) => item.artifactId !== artifactId),
        }));
    }, []);

    return {
        items: state.items,
        error: state.error,
        hasMore: state.nextCursor !== undefined,
        nextCursor: state.nextCursor,
        isLoadingMore: state.isLoadingMore,
        isSearching: query.trim() !== debouncedQuery,
        loadMore,
        retry,
        upsert,
        remove,
    };
}
