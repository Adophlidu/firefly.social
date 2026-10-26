'use client';

import { ChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { useRouter } from 'next/navigation.js';
import { memo, useEffect, useState } from 'react';

import { type ChatSessionRow, deleteSession, listSessions, updateSession } from '#/lib/api.js';

// Survives ChatSession remounts (keyed by session id) so reopening History
// doesn't flash a spinner.
let cachedSessions: ChatSessionRow[] | null = null;
let cachedArchivedSessions: ChatSessionRow[] | null = null;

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
    const [archivedSessions, setArchivedSessions] = useState<ChatSessionRow[] | null>(cachedArchivedSessions);
    const [error, setError] = useState(false);
    const [archivedError, setArchivedError] = useState(false);
    // Bumped by Retry to re-run the load effect.
    const [attempt, setAttempt] = useState(0);
    const [archivedAttempt, setArchivedAttempt] = useState(0);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        listSessions()
            .then(({ sessions: next }) => {
                if (cancelled) return;
                cachedSessions = next;
                setSessions(next);
                setError(false);
            })
            .catch(() => {
                if (!cancelled && cachedSessions === null) setError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [open, attempt]);

    // Prefetch archived whenever History opens so the archive header control
    // can appear only when there is at least one archived thread.
    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        listSessions({ archived: true })
            .then(({ sessions: next }) => {
                if (cancelled) return;
                cachedArchivedSessions = next;
                setArchivedSessions(next);
                setArchivedError(false);
            })
            .catch(() => {
                if (!cancelled && cachedArchivedSessions === null) setArchivedError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [open, archivedAttempt]);

    const handleRetry = () => {
        setError(false);
        setAttempt((n) => n + 1);
    };

    const handleRetryArchived = () => {
        setArchivedError(false);
        setArchivedAttempt((n) => n + 1);
    };

    const openSession = (sessionId: string) => {
        onClose();
        router.push(`/${sessionId}`);
    };

    const handleRename = (sessionId: string, title: string) => {
        const mapTitle = (current: ChatSessionRow[] | null) => {
            const next = current?.map((s) => (s.sessionId === sessionId ? { ...s, title } : s)) ?? current;
            return next;
        };
        setSessions((current) => {
            const next = mapTitle(current);
            cachedSessions = next;
            return next;
        });
        setArchivedSessions((current) => {
            const next = mapTitle(current);
            cachedArchivedSessions = next;
            return next;
        });
        void updateSession(sessionId, { title }).catch(() => {});
    };

    const handlePin = (sessionId: string, isPinned: boolean) => {
        const mapPin = (current: ChatSessionRow[] | null) => {
            const next =
                current?.map((s) =>
                    s.sessionId === sessionId
                        ? { ...s, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null }
                        : s,
                ) ?? current;
            return next;
        };
        setSessions((current) => {
            const next = mapPin(current);
            cachedSessions = next;
            return next;
        });
        setArchivedSessions((current) => {
            const next = mapPin(current);
            cachedArchivedSessions = next;
            return next;
        });
        void updateSession(sessionId, { isPinned }).catch(() => {});
    };

    const handleArchive = (sessionId: string) => {
        const fromActive = (sessions ?? cachedSessions)?.find((session) => session.sessionId === sessionId);
        setSessions((current) => {
            const next = current?.filter((session) => session.sessionId !== sessionId) ?? current;
            cachedSessions = next;
            return next;
        });
        if (fromActive) {
            const archivedAt = new Date().toISOString();
            const row: ChatSessionRow = {
                ...fromActive,
                isArchived: true,
                archivedAt,
                isPinned: false,
                pinnedAt: null,
            };
            setArchivedSessions((current) => {
                const next = current ? [row, ...current.filter((session) => session.sessionId !== sessionId)] : [row];
                cachedArchivedSessions = next;
                return next;
            });
        }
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
        setArchivedSessions((current) => {
            const next = current?.filter((session) => session.sessionId !== sessionId) ?? current;
            cachedArchivedSessions = next;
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
            archivedSessions={archivedSessions ?? undefined}
            error={error}
            archivedError={archivedError}
            onRetry={handleRetry}
            onRetryArchived={handleRetryArchived}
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
