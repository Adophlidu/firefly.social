'use client';

import { ChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { useRouter } from 'next/navigation.js';
import { memo, useEffect, useState } from 'react';

import { type ChatSessionRow, deleteSession, listSessions, updateSession } from '#/lib/api.js';

// Survives ChatSession remounts (keyed by session id) so reopening History
// doesn't flash a spinner.
let cachedSessions: ChatSessionRow[] | null = null;
let cachedNextCursor: string | undefined;

interface ChatHistoryPanelProps {
    open: boolean;
    onClose: () => void;
    onExited?: () => void;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onNewChat: () => void;
    onArchive?: (sessionId: string) => void;
}

export const ChatHistoryPanel = memo(function ChatHistoryPanel({
    open,
    onClose,
    onExited,
    activeSessionId,
    streamingSessionId = null,
    onNewChat,
    onArchive,
}: ChatHistoryPanelProps) {
    const router = useRouter();
    const [sessions, setSessions] = useState<ChatSessionRow[] | null>(cachedSessions);
    const [nextCursor, setNextCursor] = useState<string | undefined>(cachedNextCursor);
    const [error, setError] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    // Bumped by Retry to re-run the load effect.
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        listSessions()
            .then(({ sessions: next, nextCursor: cursor }) => {
                if (cancelled) return;
                cachedSessions = next;
                cachedNextCursor = cursor;
                setSessions(next);
                setNextCursor(cursor);
                setError(false);
            })
            .catch(() => {
                if (!cancelled && cachedSessions === null) setError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [open, attempt]);

    const handleRetry = () => {
        setError(false);
        setAttempt((n) => n + 1);
    };

    const handleLoadMore = () => {
        if (!nextCursor || isLoadingMore) return;
        setIsLoadingMore(true);
        void listSessions({ cursor: nextCursor })
            .then(({ sessions: more, nextCursor: cursor }) => {
                setSessions((current) => {
                    const merged = [...(current ?? []), ...more];
                    cachedSessions = merged;
                    return merged;
                });
                cachedNextCursor = cursor;
                setNextCursor(cursor);
            })
            .catch(() => {
                // Keep the rows already on screen; the user can scroll again to retry.
            })
            .finally(() => setIsLoadingMore(false));
    };

    const openSession = (sessionId: string) => {
        onClose();
        router.push(`/${sessionId}`);
    };

    const handleRename = (sessionId: string, title: string) => {
        setSessions((current) => {
            const next = current?.map((s) => (s.sessionId === sessionId ? { ...s, title } : s)) ?? current;
            cachedSessions = next;
            return next;
        });
        void updateSession(sessionId, { title }).catch(() => {});
    };

    const handlePin = (sessionId: string, isPinned: boolean) => {
        setSessions((current) => {
            const next =
                current?.map((s) =>
                    s.sessionId === sessionId
                        ? { ...s, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null }
                        : s,
                ) ?? current;
            cachedSessions = next;
            return next;
        });
        void updateSession(sessionId, { isPinned }).catch(() => {});
    };

    const handleArchive = (sessionId: string) => {
        setSessions((current) => {
            const next = current?.filter((session) => session.sessionId !== sessionId) ?? current;
            cachedSessions = next;
            return next;
        });
        void updateSession(sessionId, { isArchived: true }).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        onArchive?.(sessionId);
    };

    const handleDelete = (sessionId: string) => {
        setSessions((current) => {
            const next = current?.filter((session) => session.sessionId !== sessionId) ?? current;
            cachedSessions = next;
            return next;
        });
        void deleteSession(sessionId).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        if (sessionId === activeSessionId) onNewChat();
    };

    return (
        <ChatHistoryDrawer
            open={open}
            onClose={onClose}
            onExited={onExited}
            onNewChat={onNewChat}
            sessions={sessions ?? undefined}
            error={error}
            onRetry={handleRetry}
            hasMore={nextCursor !== undefined}
            isLoadingMore={isLoadingMore}
            onLoadMore={handleLoadMore}
            activeSessionId={activeSessionId}
            streamingSessionId={streamingSessionId}
            onSelect={openSession}
            onRename={handleRename}
            onPin={handlePin}
            onArchive={handleArchive}
            onDelete={handleDelete}
        />
    );
});
