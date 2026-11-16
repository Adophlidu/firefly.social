import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import type { MessageStreamEvent } from 'eve/client';
import type { UseEveAgentStatus } from 'eve/react';
import { type RefObject, useCallback, useEffect, useRef } from 'react';

import type { ChatSessionHistory } from '#/lib/api.js';
import { historyStreamIndex, writeCachedHistory } from '#/lib/historyCache.js';
import { buildHistorySnapshot } from '#/lib/historySnapshot.js';
import type { ChatModelId } from '#/lib/models.js';

interface UseHistoryCacheSyncOptions {
    initialData: ChatSessionHistory | null;
    latestData: ChatSessionHistory | null;
    status: UseEveAgentStatus;
    cursor: { sessionId: string; streamIndex: number } | undefined;
    events: readonly MessageStreamEvent[];
    isIncognito: boolean;
    isArchived: boolean;
    isBookmarked: boolean;
    selectedModelId: ChatModelId;
    feedbackByTurnRef: RefObject<Readonly<Record<string, MessageFeedback>>>;
}

/** Caches each settled turn, so a reopen paints it without waiting on `/history`. */
export function useHistoryCacheSync({
    initialData,
    latestData,
    status,
    cursor,
    events,
    isIncognito,
    isArchived,
    isBookmarked,
    selectedModelId,
    feedbackByTurnRef,
}: UseHistoryCacheSyncOptions) {
    // Turns a regenerate retired in this mount, by turn id, so a cached
    // snapshot leaves them out the way `/history` does.
    const supersededTurnIdsRef = useRef<ReadonlySet<string>>(new Set());
    const cacheMetaRef = useRef({ isArchived, isBookmarked, selectedModelId, latestData });
    cacheMetaRef.current = { isArchived, isBookmarked, selectedModelId, latestData };
    const cachedStreamIndexRef = useRef(initialData ? historyStreamIndex(initialData) : 0);

    useEffect(() => {
        if (isIncognito) return;
        if (status !== 'ready' || !cursor || cursor.streamIndex <= cachedStreamIndexRef.current) return;
        cachedStreamIndexRef.current = cursor.streamIndex;
        const meta = cacheMetaRef.current;
        void writeCachedHistory(
            cursor.sessionId,
            buildHistorySnapshot({
                sessionId: cursor.sessionId,
                base: meta.latestData ?? initialData,
                events,
                streamIndex: cursor.streamIndex,
                supersededTurnIds: supersededTurnIdsRef.current,
                feedback: feedbackByTurnRef.current,
                isArchived: meta.isArchived,
                isBookmarked: meta.isBookmarked,
                modelId: meta.selectedModelId,
                now: new Date().toISOString(),
            }),
        );
    }, [isIncognito, status, cursor, events, initialData, feedbackByTurnRef]);

    /** A regenerate retired this turn; later snapshots leave it out. */
    const markSuperseded = useCallback((turnId: string) => {
        supersededTurnIdsRef.current = new Set([...supersededTurnIdsRef.current, turnId]);
    }, []);

    return { markSuperseded };
}
