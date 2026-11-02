'use client';

import { ChatHistoryDrawer as GenericChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { deleteSandboxFilesForSession } from '@dimensiondev/ui/sandboxFiles';
import { useChatHistoryFiles } from '@dimensiondev/ui/useChatHistoryFiles';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { memo, useMemo } from 'react';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    CHAT_BOOKMARKED_SESSIONS_QUERY_KEY,
    CHAT_SESSIONS_QUERY_KEY,
    type ChatSessionsInfiniteData,
    mapChatSessionsPages,
    useBookmarkedChatSessions,
    useChatSessions,
} from '#/hooks/useChatSessions.js';
import { type ChatSessionRow, deleteChatSession, updateChatSession } from '#/libs/ChatSessionsApi.js';
import { useMediaViewerStore } from '#/store/useMediaViewerStore.js';

interface ChatHistoryDrawerProps {
    open: boolean;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onClose: () => void;
    onExited?: () => void;
    onSelect: (sessionId: string) => void;
    onNewChat: () => void;
    onArchive?: (sessionId: string) => void;
    /** Opens the thread that produced a sandbox file and scrolls to it. */
    onLocateFile: (sessionId: string, url: string) => void;
}

/**
 * Host-side history drawer. Rendered as a sibling of the chat iframe in
 * ChatEmbed.tsx (not inside it) so its `fixed inset-0` covers the real
 * browser viewport and slides in from the actual screen edge — an iframe's
 * own `fixed` positioning can only ever fill its own box, which is why this
 * used to live inside apps/chat as ChatHistoryPanel.tsx.
 */
export const ChatHistoryDrawer = memo(function ChatHistoryDrawer({
    open,
    activeSessionId,
    streamingSessionId = null,
    onClose,
    onExited,
    onSelect,
    onNewChat,
    onArchive,
    onLocateFile,
}: ChatHistoryDrawerProps) {
    const queryClient = useQueryClient();
    const openMediaViewer = useMediaViewerStore.use.open();
    const {
        data: sessions,
        isError,
        isFetching,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
        refetch,
    } = useChatSessions(open);
    const bookmarked = useBookmarkedChatSessions(open);

    // A row can sit in both Chats and Bookmarks; every row action edits both caches.
    const patchSessions = (mapSession: (session: ChatSessionRow) => ChatSessionRow | null) => {
        for (const queryKey of [CHAT_SESSIONS_QUERY_KEY, CHAT_BOOKMARKED_SESSIONS_QUERY_KEY]) {
            queryClient.setQueryData(queryKey, (current: ChatSessionsInfiniteData | undefined) =>
                mapChatSessionsPages(current, mapSession),
            );
        }
    };

    const sessionTitles = useMemo(
        () => new Map(sessions?.map((session) => [session.sessionId, session.title])),
        [sessions],
    );
    const files = useChatHistoryFiles({
        open,
        sessionTitles,
        onLocate: (file) => {
            onClose();
            onLocateFile(file.sessionId, file.url);
        },
        onOpenPreview: ({ url, title, offline }) => {
            onClose();
            openMediaViewer({ url, title, offline });
        },
    });

    const handleSelect = (sessionId: string) => {
        onClose();
        onSelect(sessionId);
    };

    const handleRename = (sessionId: string, title: string) => {
        patchSessions((s) => (s.sessionId === sessionId ? { ...s, title } : s));
        void updateChatSession(sessionId, { title }).catch(() => {
            // best-effort: a stale title reappearing on next open is an acceptable failure mode
        });
    };

    const handlePin = (sessionId: string, isPinned: boolean) => {
        patchSessions((s) =>
            s.sessionId === sessionId ? { ...s, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null } : s,
        );
        void updateChatSession(sessionId, { isPinned }).catch(() => {
            // best-effort: a stale pin state reappearing on next open is an acceptable failure mode
        });
    };

    const handleArchive = (sessionId: string) => {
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

            patchSessions((s) => (s.sessionId === sessionId ? null : s));
            // Refetch the Settings archived list once the PATCH lands.
            void updateChatSession(sessionId, { isArchived: true })
                .catch(() => {
                    // best-effort: the row already left the list; a stale entry reappearing on next open is fine
                })
                .finally(() => void queryClient.invalidateQueries({ queryKey: CHAT_ARCHIVED_SESSIONS_QUERY_KEY }));
            onArchive?.(sessionId);
        })();
    };

    const handleDelete = (sessionId: string) => {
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

            patchSessions((s) => (s.sessionId === sessionId ? null : s));
            void deleteSandboxFilesForSession(sessionId).catch(() => undefined);
            void deleteChatSession(sessionId).catch(() => {
                // best-effort: the row already left the list; a stale entry reappearing on next open is fine
            });
            if (sessionId === activeSessionId) onNewChat();
        })();
    };

    return (
        <GenericChatHistoryDrawer
            open={open}
            onClose={onClose}
            onExited={onExited}
            onNewChat={onNewChat}
            sessions={sessions}
            error={Boolean(isError && sessions === undefined && !isFetching)}
            onRetry={() => void refetch()}
            hasMore={Boolean(hasNextPage)}
            isLoadingMore={isFetchingNextPage}
            onLoadMore={() => {
                if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
            }}
            activeSessionId={activeSessionId}
            streamingSessionId={streamingSessionId}
            onSelect={handleSelect}
            onRename={handleRename}
            onPin={handlePin}
            onArchive={handleArchive}
            onDelete={handleDelete}
            bookmarks={{
                sessions: bookmarked.data,
                error: Boolean(bookmarked.isError && bookmarked.data === undefined && !bookmarked.isFetching),
                onRetry: () => void bookmarked.refetch(),
                hasMore: Boolean(bookmarked.hasNextPage),
                isLoadingMore: bookmarked.isFetchingNextPage,
                onLoadMore: () => {
                    if (bookmarked.hasNextPage && !bookmarked.isFetchingNextPage) void bookmarked.fetchNextPage();
                },
            }}
            files={files}
        />
    );
});
