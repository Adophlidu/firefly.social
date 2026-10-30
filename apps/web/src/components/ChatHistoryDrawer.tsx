'use client';

import { ChatHistoryDrawer as GenericChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { memo } from 'react';

import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    CHAT_SESSIONS_QUERY_KEY,
    type ChatSessionsInfiniteData,
    mapChatSessionsPages,
    useChatSessions,
} from '#/hooks/useChatSessions.js';
import { deleteChatSession, updateChatSession } from '#/libs/ChatSessionsApi.js';

interface ChatHistoryDrawerProps {
    open: boolean;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onClose: () => void;
    onExited?: () => void;
    onSelect: (sessionId: string) => void;
    onNewChat: () => void;
    onArchive?: (sessionId: string) => void;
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
}: ChatHistoryDrawerProps) {
    const queryClient = useQueryClient();
    const {
        data: sessions,
        isError,
        isFetching,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
        refetch,
    } = useChatSessions(open);

    const handleSelect = (sessionId: string) => {
        onClose();
        onSelect(sessionId);
    };

    const handleRename = (sessionId: string, title: string) => {
        queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, (current: ChatSessionsInfiniteData | undefined) =>
            mapChatSessionsPages(current, (s) => (s.sessionId === sessionId ? { ...s, title } : s)),
        );
        void updateChatSession(sessionId, { title }).catch(() => {
            // best-effort: a stale title reappearing on next open is an acceptable failure mode
        });
    };

    const handlePin = (sessionId: string, isPinned: boolean) => {
        queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, (current: ChatSessionsInfiniteData | undefined) =>
            mapChatSessionsPages(current, (s) =>
                s.sessionId === sessionId
                    ? { ...s, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null }
                    : s,
            ),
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

            queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, (current: ChatSessionsInfiniteData | undefined) =>
                mapChatSessionsPages(current, (s) => (s.sessionId === sessionId ? null : s)),
            );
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

            queryClient.setQueryData(CHAT_SESSIONS_QUERY_KEY, (current: ChatSessionsInfiniteData | undefined) =>
                mapChatSessionsPages(current, (s) => (s.sessionId === sessionId ? null : s)),
            );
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
        />
    );
});
