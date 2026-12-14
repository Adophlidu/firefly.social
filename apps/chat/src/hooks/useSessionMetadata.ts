import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { TurnAddress } from '#/hooks/useChatAgent.js';
import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { useHostMessage } from '#/hooks/useHostMessage.js';
import {
    type ChatSessionHistory,
    clearTurnFeedback,
    setTurnFeedback,
    updateSession,
    waitForSessionTitle,
} from '#/lib/api.js';
import { deleteCachedHistory } from '#/lib/historyCache.js';
import {
    isHostSessionArchivedMessage,
    isHostSessionRenamedMessage,
    requestHostBookmarkSync,
    requestHostSessionsChanged,
} from '#/lib/iframeBridge.js';
import { segmentTag, tagKeys } from '#/lib/threadSegments.js';

// A held title request that answers `null` is a slow title model; ask once more, then give up.
const TITLE_WAIT_ATTEMPTS = 2;

type FeedbackByTurn = Readonly<Record<string, MessageFeedback>>;

function withFeedback(current: FeedbackByTurn, turnId: string, value: MessageFeedback | null): FeedbackByTurn {
    const updated: Record<string, MessageFeedback> = { ...current };
    if (value) updated[turnId] = value;
    else delete updated[turnId];
    return updated;
}

/** A thread's ratings under the ids its messages carry on screen. */
function threadFeedback(history: ChatSessionHistory | null): FeedbackByTurn {
    return history ? tagKeys(history.feedback, segmentTag(history.session)) : {};
}

interface UseSessionMetadataOptions {
    initialData: ChatSessionHistory | null;
    /** The threads `initialData` continues; their replies keep their ratings. */
    earlierData: readonly ChatSessionHistory[];
    /** A fresh `/history` that extends a cached `initialData`. */
    latestData: ChatSessionHistory | null;
    sessionId: string | null;
    isIncognito: boolean;
    /** A turn is streaming; the title is only fetched once it settles. */
    isBusy: boolean;
    /** Bookmarking waits for a finished turn, like sharing. */
    canBookmark: boolean;
    /** Which session and turn a message's `turnId` names. */
    resolveTurn: (turnId: string) => TurnAddress | null;
}

/** The thread's title, archive and bookmark flags and per-turn feedback, with their optimistic updates. */
export function useSessionMetadata({
    initialData,
    earlierData,
    latestData,
    sessionId,
    isIncognito,
    isBusy,
    canBookmark,
    resolveTurn,
}: UseSessionMetadataOptions) {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [isArchived, setIsArchived] = useState(initialData?.session.isArchived ?? false);
    const [title, setTitle] = useState(initialData?.session.title ?? null);
    const [isBookmarked, setIsBookmarked] = useState(initialData?.session.isBookmarked ?? false);
    const [isBookmarkBusy, setIsBookmarkBusy] = useState(false);
    const [feedbackByTurn, setFeedbackByTurn] = useState<FeedbackByTurn>(() =>
        Object.assign({}, ...[...earlierData, initialData].map(threadFeedback)),
    );
    const feedbackByTurnRef = useRef(feedbackByTurn);
    feedbackByTurnRef.current = feedbackByTurn;

    // Fresh metadata replaces what the cache mounted with, except where the person changed it since.
    useEffect(() => {
        if (!latestData || !initialData) return;
        const mounted = initialData.session;
        setIsArchived((current) => (current === mounted.isArchived ? latestData.session.isArchived : current));
        setTitle((current) => (current === mounted.title ? latestData.session.title : current));
        setIsBookmarked((current) =>
            current === (mounted.isBookmarked ?? false) ? (latestData.session.isBookmarked ?? false) : current,
        );
        setFeedbackByTurn((current) => {
            const mountedFeedback = threadFeedback(initialData);
            // Under the mount's ids, whatever the fresh row says it continues.
            const freshFeedback = tagKeys(latestData.feedback, segmentTag(mounted));
            const updated: Record<string, MessageFeedback> = { ...current };
            for (const turnId of new Set([...Object.keys(mountedFeedback), ...Object.keys(freshFeedback)])) {
                if (current[turnId] !== mountedFeedback[turnId]) continue;
                const fresh = freshFeedback[turnId];
                if (fresh) updated[turnId] = fresh;
                else delete updated[turnId];
            }

            return updated;
        });
    }, [initialData, latestData]);

    useHostMessage(isHostSessionArchivedMessage, (data) => {
        if (data.sessionId === sessionId) setIsArchived(true);
    });
    useHostMessage(isHostSessionRenamedMessage, (data) => {
        if (data.sessionId === sessionId) setTitle(data.title);
    });

    // The stream never carries the title the backend gives a new thread, so once a turn
    // settles, hold a title request that the backend answers as soon as it names the thread.
    const hasTitle = title !== null;
    useEffect(() => {
        // The backend names no private session.
        if (hasTitle || isBusy || !sessionId || isIncognito) return;
        const controller = new AbortController();
        void (async () => {
            for (let attempt = 0; attempt < TITLE_WAIT_ATTEMPTS; attempt += 1) {
                const next = await waitForSessionTitle(sessionId, controller.signal).catch(() => null);
                if (controller.signal.aborted) return;
                if (next) {
                    setTitle((current) => current ?? next);
                    return;
                }
            }
        })();
        return () => controller.abort();
    }, [hasTitle, isBusy, sessionId, isIncognito]);

    /** The standalone history panel archived a thread; this one if the id matches. */
    const markArchived = (archivedSessionId: string) => {
        if (archivedSessionId === sessionId) setIsArchived(true);
    };

    const rename = (nextTitle: string) => {
        if (!sessionId) return;
        const previous = title;
        setTitle(nextTitle);
        void updateSession(sessionId, { title: nextTitle })
            .then(() => requestHostSessionsChanged())
            .catch(() => {
                setTitle(previous);
                enqueueSnackbar(t`Could not rename this chat.`, { variant: 'error' });
            });
    };

    const toggleBookmark = () => {
        if (!sessionId || !canBookmark || isBookmarkBusy) return;
        const session = sessionId;
        const next = !isBookmarked;
        setIsBookmarked(next);
        setIsBookmarkBusy(true);
        void updateSession(session, { isBookmarked: next })
            .then(() => requestHostBookmarkSync(session))
            .catch(() => {
                setIsBookmarked(!next);
                enqueueSnackbar(next ? t`Could not bookmark this chat.` : t`Could not remove the bookmark.`, {
                    variant: 'error',
                });
            })
            .finally(() => setIsBookmarkBusy(false));
    };

    // An earlier session's saved copy is reused as it is, so it must not keep the old rating.
    const dropEarlierCache = useCallback(
        (turn: TurnAddress) => {
            if (turn.sessionId !== sessionId) void deleteCachedHistory(turn.sessionId);
        },
        [sessionId],
    );

    const setFeedback = useCallback(
        (turnId: string, next: MessageFeedback | null) => {
            const turn = resolveTurn(turnId);
            if (!turn) return;
            const previous = feedbackByTurnRef.current[turnId] ?? null;
            setFeedbackByTurn((current) => withFeedback(current, turnId, next));
            dropEarlierCache(turn);
            const request = next
                ? setTurnFeedback(turn.sessionId, turn.turnId, next)
                : clearTurnFeedback(turn.sessionId, turn.turnId);
            request.catch(() => {
                // Roll back only if no later click has changed this turn since.
                if ((feedbackByTurnRef.current[turnId] ?? null) === next) {
                    setFeedbackByTurn((current) => withFeedback(current, turnId, previous));
                }
                enqueueSnackbar(t`Could not save your feedback.`, { variant: 'error' });
            });
        },
        [resolveTurn, dropEarlierCache, enqueueSnackbar, t],
    );

    const submitFeedbackComment = useCallback(
        (turnId: string, comment: string) => {
            const turn = resolveTurn(turnId);
            if (!turn) return;
            const trimmed = comment.trim();
            if (!trimmed) return;
            const previous = feedbackByTurnRef.current[turnId] ?? null;
            // One PUT after the user confirms a reason — opening the menu alone does not rate.
            setFeedbackByTurn((current) => withFeedback(current, turnId, 'dislike'));
            dropEarlierCache(turn);
            void setTurnFeedback(turn.sessionId, turn.turnId, 'dislike', trimmed).catch(() => {
                if ((feedbackByTurnRef.current[turnId] ?? null) === 'dislike') {
                    setFeedbackByTurn((current) => withFeedback(current, turnId, previous));
                }
                enqueueSnackbar(t`Could not save your feedback.`, { variant: 'error' });
            });
        },
        [resolveTurn, dropEarlierCache, enqueueSnackbar, t],
    );

    return {
        title,
        isArchived,
        isBookmarked,
        isBookmarkBusy,
        feedbackByTurn,
        /** Read by the history cache, which snapshots outside render. */
        feedbackByTurnRef,
        markArchived,
        rename,
        toggleBookmark,
        setFeedback,
        submitFeedbackComment,
    };
}
