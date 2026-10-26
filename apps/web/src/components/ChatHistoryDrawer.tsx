'use client';

import { ChatHistoryDrawer as GenericChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { useQueryClient } from '@tanstack/react-query';
import { memo } from 'react';

import {
    CHAT_ARCHIVED_SESSIONS_QUERY_KEY,
    CHAT_SESSIONS_QUERY_KEY,
    useArchivedChatSessions,
    useChatSessions,
} from '#/hooks/useChatSessions.js';
import { type ChatSessionRow, deleteChatSession, updateChatSession } from '#/libs/ChatSessionsApi.js';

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
    const { data: sessions, isError, isFetching, refetch } = useChatSessions(open);
    // Prefetch whenever History opens so the archive header control can appear
    // only when there is at least one archived thread.
    const {
        data: archivedSessions,
        isError: archivedIsError,
        isFetching: archivedIsFetching,
        refetch: refetchArchived,
    } = useArchivedChatSessions(open);

    const handleSelect = (sessionId: string) => {
        onClose();
        onSelect(sessionId);
    };

    const handleRename = (sessionId: string, title: string) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.map((s) => (s.sessionId === sessionId ? { ...s, title } : s)),
        );
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, (current) =>
            current?.map((s) => (s.sessionId === sessionId ? { ...s, title } : s)),
        );
        void updateChatSession(sessionId, { title }).catch(() => {
            // best-effort: a stale title reappearing on next open is an acceptable failure mode
        });
    };

    const handlePin = (sessionId: string, isPinned: boolean) => {
        const patch = (current: ChatSessionRow[] | undefined) =>
            current?.map((s) =>
                s.sessionId === sessionId
                    ? { ...s, isPinned, pinnedAt: isPinned ? new Date().toISOString() : null }
                    : s,
            );
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, patch);
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, patch);
        void updateChatSession(sessionId, { isPinned }).catch(() => {
            // best-effort: a stale pin state reappearing on next open is an acceptable failure mode
        });
    };

    const handleArchive = (sessionId: string) => {
        const fromActive = queryClient
            .getQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY)
            ?.find((session) => session.sessionId === sessionId);
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.filter((session) => session.sessionId !== sessionId),
        );
        if (fromActive) {
            const archivedAt = new Date().toISOString();
            queryClient.setQueryData<ChatSessionRow[]>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, (current) => {
                const row = { ...fromActive, isArchived: true, archivedAt, isPinned: false, pinnedAt: null };
                if (current === undefined) return [row];
                return [row, ...current.filter((session) => session.sessionId !== sessionId)];
            });
        } else {
            void queryClient.invalidateQueries({ queryKey: CHAT_ARCHIVED_SESSIONS_QUERY_KEY });
        }
        void updateChatSession(sessionId, { isArchived: true }).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        onArchive?.(sessionId);
    };

    const handleDelete = (sessionId: string) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.filter((session) => session.sessionId !== sessionId),
        );
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, (current) =>
            current?.filter((session) => session.sessionId !== sessionId),
        );
        void deleteChatSession(sessionId).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        if (sessionId === activeSessionId) onNewChat();
    };

    return (
        <GenericChatHistoryDrawer
            open={open}
            onClose={onClose}
            onExited={onExited}
            onNewChat={onNewChat}
            sessions={sessions}
            archivedSessions={archivedSessions}
            error={isError ? !isFetching : false}
            archivedError={archivedIsError ? !archivedIsFetching : false}
            onRetry={() => void refetch()}
            onRetryArchived={() => void refetchArchived()}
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
