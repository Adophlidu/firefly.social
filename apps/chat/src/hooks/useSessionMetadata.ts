import type { MessageFeedback } from '@dimensiondev/ui/MessageActions';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useEnqueueSnackbar } from '#/hooks/useEnqueueSnackbar.js';
import { useHostMessage } from '#/hooks/useHostMessage.js';
import {
    type ChatSessionHistory,
    clearTurnFeedback,
    getSessionHistory,
    setTurnFeedback,
    updateSession,
} from '#/lib/api.js';
import {
    isHostSessionArchivedMessage,
    isHostSessionRenamedMessage,
    requestHostBookmarkSync,
    requestHostSessionsChanged,
} from '#/lib/iframeBridge.js';

const TITLE_REFRESH_DELAYS_MS = [1500, 5000, 15_000];

type FeedbackByTurn = Readonly<Record<string, MessageFeedback>>;

function withFeedback(current: FeedbackByTurn, turnId: string, value: MessageFeedback | null): FeedbackByTurn {
    const updated: Record<string, MessageFeedback> = { ...current };
    if (value) updated[turnId] = value;
    else delete updated[turnId];
    return updated;
}

interface UseSessionMetadataOptions {
    initialData: ChatSessionHistory | null;
    /** A fresh `/history` that extends a cached `initialData`. */
    latestData: ChatSessionHistory | null;
    sessionId: string | null;
    isIncognito: boolean;
    /** A turn is streaming; the title is only fetched once it settles. */
    isBusy: boolean;
    /** Bookmarking waits for a finished turn, like sharing. */
    canBookmark: boolean;
}

/** The thread's title, archive and bookmark flags and per-turn feedback, with their optimistic updates. */
export function useSessionMetadata({
    initialData,
    latestData,
    sessionId,
    isIncognito,
    isBusy,
    canBookmark,
}: UseSessionMetadataOptions) {
    const { t } = useLingui();
    const enqueueSnackbar = useEnqueueSnackbar();
    const [isArchived, setIsArchived] = useState(initialData?.session.isArchived ?? false);
    const [title, setTitle] = useState(initialData?.session.title ?? null);
    const [isBookmarked, setIsBookmarked] = useState(initialData?.session.isBookmarked ?? false);
    const [isBookmarkBusy, setIsBookmarkBusy] = useState(false);
    const [feedbackByTurn, setFeedbackByTurn] = useState<FeedbackByTurn>(() => initialData?.feedback ?? {});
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
            const mountedFeedback = initialData.feedback ?? {};
            const freshFeedback = latestData.feedback ?? {};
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

    // The stream never carries the title the backend gives a new thread, and the backend
    // writes it some time after the turn, so ask a few times once a turn settles.
    const hasTitle = title !== null;
    useEffect(() => {
        // The backend names no private session.
        if (hasTitle || isBusy || !sessionId || isIncognito) return;
        let attempt = 0;
        let timer: number | undefined;
        const schedule = () => {
            const delay = TITLE_REFRESH_DELAYS_MS[attempt];
            if (delay === undefined) return;
            attempt += 1;
            timer = window.setTimeout(() => {
                getSessionHistory(sessionId)
                    .then(({ session }) => {
                        if (session.title) setTitle((current) => current ?? session.title);
                        else schedule();
                    })
                    .catch(() => {});
            }, delay);
        };
        schedule();
        return () => {
            attempt = TITLE_REFRESH_DELAYS_MS.length;
            window.clearTimeout(timer);
        };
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

    const setFeedback = useCallback(
        (turnId: string, next: MessageFeedback | null) => {
            if (!sessionId) return;
            const previous = feedbackByTurnRef.current[turnId] ?? null;
            setFeedbackByTurn((current) => withFeedback(current, turnId, next));
            const request = next ? setTurnFeedback(sessionId, turnId, next) : clearTurnFeedback(sessionId, turnId);
            request.catch(() => {
                // Roll back only if no later click has changed this turn since.
                if ((feedbackByTurnRef.current[turnId] ?? null) === next) {
                    setFeedbackByTurn((current) => withFeedback(current, turnId, previous));
                }
                enqueueSnackbar(t`Could not save your feedback.`, { variant: 'error' });
            });
        },
        [sessionId, enqueueSnackbar, t],
    );

    const submitFeedbackComment = useCallback(
        (turnId: string, comment: string) => {
            if (!sessionId) return;
            const trimmed = comment.trim();
            if (!trimmed) return;
            const previous = feedbackByTurnRef.current[turnId] ?? null;
            // One PUT after the user confirms a reason — opening the menu alone does not rate.
            setFeedbackByTurn((current) => withFeedback(current, turnId, 'dislike'));
            void setTurnFeedback(sessionId, turnId, 'dislike', trimmed).catch(() => {
                if ((feedbackByTurnRef.current[turnId] ?? null) === 'dislike') {
                    setFeedbackByTurn((current) => withFeedback(current, turnId, previous));
                }
                enqueueSnackbar(t`Could not save your feedback.`, { variant: 'error' });
            });
        },
        [sessionId, enqueueSnackbar, t],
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
