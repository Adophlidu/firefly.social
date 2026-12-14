import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import type { SessionStreamEvent } from 'eve/client';
import { type RefObject, useCallback, useEffect, useRef } from 'react';

import type { TurnAddress } from '#/hooks/useChatAgent.js';
import type { ChatSessionHistory } from '#/lib/api.js';
import { deleteCachedHistory, writeCachedHistory } from '#/lib/historyCache.js';
import { buildHistorySnapshot } from '#/lib/historySnapshot.js';
import type { ChatModelId } from '#/lib/models.js';
import { pickTaggedKeys } from '#/lib/threadSegments.js';

interface UseHistoryCacheSyncOptions {
    initialData: ChatSessionHistory | null;
    latestData: ChatSessionHistory | null;
    /** Idle with no open turn: the only state worth caching. */
    isSettled: boolean;
    /** The live session's id tag, which its keys in `feedbackByTurnRef` carry. */
    tag: string | null;
    /** The stream cursor the live session hydrated up to; nothing at or below it is rewritten. */
    mountedStreamIndex: number;
    cursor: { sessionId: string; streamIndex: number } | undefined;
    events: readonly SessionStreamEvent[];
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
    isSettled,
    tag,
    mountedStreamIndex,
    cursor,
    events,
    isIncognito,
    isArchived,
    isBookmarked,
    selectedModelId,
    feedbackByTurnRef,
}: UseHistoryCacheSyncOptions) {
    const cacheMetaRef = useRef({ isArchived, isBookmarked, selectedModelId, latestData });
    cacheMetaRef.current = { isArchived, isBookmarked, selectedModelId, latestData };
    const liveSessionId = cursor?.sessionId;
    // Per live session: the line already cached, and the turns a regenerate retired in this mount, so a
    // cached snapshot leaves them out the way `/history` does.
    const progressRef = useRef({
        sessionId: liveSessionId,
        streamIndex: mountedStreamIndex,
        supersededTurnIds: new Set<string>() as ReadonlySet<string>,
    });
    if (progressRef.current.sessionId !== liveSessionId) {
        progressRef.current = {
            sessionId: liveSessionId,
            streamIndex: mountedStreamIndex,
            supersededTurnIds: new Set(),
        };
    }

    useEffect(() => {
        if (isIncognito) return;
        if (!isSettled || !cursor || cursor.streamIndex <= progressRef.current.streamIndex) return;
        progressRef.current.streamIndex = cursor.streamIndex;
        const meta = cacheMetaRef.current;
        void writeCachedHistory(
            cursor.sessionId,
            buildHistorySnapshot({
                sessionId: cursor.sessionId,
                base: meta.latestData ?? initialData,
                events,
                streamIndex: cursor.streamIndex,
                supersededTurnIds: progressRef.current.supersededTurnIds,
                feedback: pickTaggedKeys(feedbackByTurnRef.current, tag),
                isArchived: meta.isArchived,
                isBookmarked: meta.isBookmarked,
                modelId: meta.selectedModelId,
                now: new Date().toISOString(),
            }),
        );
    }, [isIncognito, isSettled, cursor, events, initialData, tag, feedbackByTurnRef]);

    /** A regenerate retired this turn; later snapshots leave it out. */
    const markSuperseded = useCallback(({ sessionId, turnId }: TurnAddress) => {
        const progress = progressRef.current;
        // An earlier session's saved copy is reused as it is, so it must not keep the turn.
        if (sessionId !== progress.sessionId) {
            void deleteCachedHistory(sessionId);
            return;
        }
        progress.supersededTurnIds = new Set([...progress.supersededTurnIds, turnId]);
    }, []);

    return { markSuperseded };
}
