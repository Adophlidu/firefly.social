'use client';

import { ChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { deleteSandboxFilesForSession } from '@dimensiondev/ui/sandboxFiles';
import { getKnownThreadChain, hideContinuedThreads, resolveThreadChain } from '@dimensiondev/utils/chatThreads';
import { Trans } from '@lingui/react/macro';
import { useRouter } from 'next/navigation.js';
import { memo, useEffect, useMemo, useState } from 'react';

import { ChatConfirmModal } from '#/components/ChatConfirmModal.js';
import { type ChatSessionRow, deleteSession, getSession, listSessions, updateSession } from '#/lib/api.js';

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

type PendingAction = { type: 'archive' | 'delete'; sessionId: string };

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
    // Keep `action` after close so the exit transition doesn't flash the wrong title.
    const [confirm, setConfirm] = useState<{ open: boolean; action: PendingAction | null }>({
        open: false,
        action: null,
    });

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

    const shownSessions = useMemo(() => (sessions ? hideContinuedThreads(sessions) : undefined), [sessions]);

    // With the threads it continues, whose rows would otherwise show up in its place.
    const removeSessionLocally = (sessionId: string) => {
        setSessions((current) => {
            const threads = new Set(getKnownThreadChain(sessionId, current ?? []));
            const next = current?.filter((session) => !threads.has(session.sessionId)) ?? current;
            cachedSessions = next;
            return next;
        });
    };

    const closeConfirm = () => setConfirm((current) => ({ ...current, open: false }));

    const confirmPending = () => {
        const action = confirm.action;
        closeConfirm();
        if (!action) return;

        const { type, sessionId } = action;
        // Resolved before any request: deleting a thread removes its link to the earlier one.
        const chain = resolveThreadChain(sessionId, sessions ?? [], async (id) => (await getSession(id)).session);
        const requestAll = async (request: (id: string) => Promise<unknown>) => {
            await Promise.all((await chain).map((id) => request(id)));
        };
        removeSessionLocally(sessionId);

        if (type === 'archive') {
            void requestAll((id) => updateSession(id, { isArchived: true })).catch(() => {
                // best-effort: the row already left the list; a stale entry reappearing on next open is fine
            });
            onArchive?.(sessionId);
            return;
        }

        void requestAll((id) => {
            void deleteSandboxFilesForSession(id).catch(() => undefined);
            return deleteSession(id);
        }).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        if (sessionId === activeSessionId) onNewChat();
    };

    const isArchiveConfirm = confirm.action?.type === 'archive';

    return (
        <>
            <ChatHistoryDrawer
                open={open}
                onClose={onClose}
                onExited={onExited}
                onNewChat={onNewChat}
                sessions={shownSessions}
                error={error}
                onRetry={handleRetry}
                hasMore={nextCursor !== undefined}
                isLoadingMore={isLoadingMore}
                onLoadMore={handleLoadMore}
                activeSessionId={activeSessionId}
                isBlankChatActive={activeSessionId === null}
                streamingSessionId={streamingSessionId}
                onSelect={openSession}
                onRename={handleRename}
                onPin={handlePin}
                onArchive={(sessionId) => setConfirm({ open: true, action: { type: 'archive', sessionId } })}
                onDelete={(sessionId) => setConfirm({ open: true, action: { type: 'delete', sessionId } })}
                telegramTab
            />
            <ChatConfirmModal
                open={confirm.open}
                onClose={closeConfirm}
                title={isArchiveConfirm ? <Trans>Archive chat?</Trans> : <Trans>Delete chat?</Trans>}
                description={
                    isArchiveConfirm ? (
                        <Trans>This chat will move to Archived chats. You can still open it there.</Trans>
                    ) : (
                        <Trans>
                            This chat will be deleted and its shared links will stop working. This can&apos;t be undone.
                        </Trans>
                    )
                }
                confirmLabel={isArchiveConfirm ? <Trans>Archive</Trans> : <Trans>Delete</Trans>}
                danger={!isArchiveConfirm}
                onConfirm={confirmPending}
            />
        </>
    );
});
