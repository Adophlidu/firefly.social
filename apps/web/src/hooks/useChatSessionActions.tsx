import { deleteSandboxFilesForSession } from '@dimensiondev/ui/sandboxFiles';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    CHAT_BOOKMARKED_SESSIONS_QUERY_KEY,
    CHAT_SESSIONS_QUERY_KEY,
    type ChatSessionsInfiniteData,
    forEachChatThread,
    getListedChatThreads,
    mapChatSessionsPages,
} from '#/hooks/useChatSessions.js';
import { type ChatSessionRow, deleteChatSession, updateChatSession } from '#/libs/ChatSessionsApi.js';

interface ChatSessionActionsOptions {
    activeSessionId: string | null;
    onArchive?: (sessionId: string) => void;
    /** Runs after the thread on screen is deleted. */
    onNewChat: () => void;
}

/** Archive and delete with their site-wide confirmations, shared by the history drawer and the thread title menu. */
export function useChatSessionActions({ activeSessionId, onArchive, onNewChat }: ChatSessionActionsOptions) {
    const queryClient = useQueryClient();

    // A row can sit in both Chats and Bookmarks; every row action edits both caches.
    const patchSessions = (mapSession: (session: ChatSessionRow) => ChatSessionRow | null) => {
        for (const queryKey of [CHAT_SESSIONS_QUERY_KEY, CHAT_BOOKMARKED_SESSIONS_QUERY_KEY]) {
            queryClient.setQueryData(queryKey, (current: ChatSessionsInfiniteData | undefined) =>
                mapChatSessionsPages(current, mapSession),
            );
        }
    };

    // With the threads it continues, whose rows would otherwise show up in its place.
    const removeSession = (sessionId: string) => {
        const threads = getListedChatThreads(queryClient, sessionId);
        patchSessions((s) => (threads.has(s.sessionId) ? null : s));
    };

    const archiveSession = (sessionId: string) => {
        void (async () => {
            const confirmed = await openAndWaitForCloseConfirmModal({
                title: <Trans>Archive chat?</Trans>,
                content: (
                    <p className="text-medium text-main">
                        <Trans>This chat will move to Archived chats. You can still open it there.</Trans>
                    </p>
                ),
                variant: 'normal',
                enableCancelButton: true,
                confirmButtonText: <Trans>Archive</Trans>,
            });
            if (!confirmed) return;

            const requests = forEachChatThread(queryClient, sessionId, (id) =>
                updateChatSession(id, { isArchived: true }),
            );
            removeSession(sessionId);
            // Refetch the Settings archived list once the PATCH lands.
            void requests
                .catch(() => {
                    // best-effort: the row already left the list; a stale entry reappearing on next open is fine
                })
                .finally(() => void queryClient.invalidateQueries({ queryKey: CHAT_ARCHIVED_SESSIONS_QUERY_KEY }));
            onArchive?.(sessionId);
        })();
    };

    const deleteSession = (sessionId: string) => {
        void (async () => {
            const confirmed = await openAndWaitForCloseConfirmModal({
                title: <Trans>Delete chat?</Trans>,
                content: (
                    <p className="text-medium text-main">
                        <Trans>
                            This chat will be deleted and its shared links will stop working. This can&apos;t be undone.
                        </Trans>
                    </p>
                ),
                variant: 'danger',
                enableCancelButton: true,
                confirmButtonText: <Trans>Delete</Trans>,
            });
            if (!confirmed) return;

            const requests = forEachChatThread(queryClient, sessionId, (id) => {
                void deleteSandboxFilesForSession(id).catch(() => undefined);
                return deleteChatSession(id);
            });
            removeSession(sessionId);
            void requests.catch(() => {
                // best-effort: the row already left the list; a stale entry reappearing on next open is fine
            });
            if (sessionId === activeSessionId) onNewChat();
        })();
    };

    return { patchSessions, archiveSession, deleteSession };
}
