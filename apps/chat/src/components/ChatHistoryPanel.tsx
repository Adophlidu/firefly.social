'use client';

import { ChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { useLingui } from '@lingui/react/macro';
import { useRouter } from 'next/navigation.js';
import { memo, useEffect, useState } from 'react';

import { type ChatSessionRow, deleteSession, listSessions, updateSession } from '#/lib/api.js';

// Survives ChatSession remounts (keyed by session id) so reopening History
// doesn't flash a spinner.
let cachedSessions: ChatSessionRow[] | null = null;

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
    const { t } = useLingui();
    const router = useRouter();
    const [sessions, setSessions] = useState<ChatSessionRow[] | null>(cachedSessions);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        let cancelled = false;
        listSessions()
            .then(({ sessions: next }) => {
                if (cancelled) return;
                cachedSessions = next;
                setSessions(next);
                setError(null);
            })
            .catch((err: unknown) => {
                if (!cancelled && cachedSessions === null) {
                    setError(err instanceof Error ? err.message : t`Failed to load history.`);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [open, t]);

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
