'use client';

import { Source, SourceInURL } from '@dimensiondev/enums';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ChatHistoryDrawer as GenericChatHistoryDrawer } from '@dimensiondev/ui/ChatHistoryDrawer';
import { Trans } from '@lingui/react/macro';
import { useQuery } from '@tanstack/react-query';
import { memo } from 'react';

import { enqueueMessageFromError } from '#/helpers/enqueueMessage.js';
import { formatAccountFromConnections } from '#/helpers/formatAccountFromConnections.js';
import { useChatSessionActions } from '#/hooks/useChatSessionActions.js';
import { useBookmarkedChatSessions, useChatSessions } from '#/hooks/useChatSessions.js';
import { updateChatSession } from '#/libs/ChatSessionsApi.js';
import { getAllConnections } from '#/providers/firefly/endpoint/getAllConnections.js';
import { startThirdPartyAuth } from '#/services/startThirdPartyAuth.js';

/** Starts the Telegram bot login, which binds Telegram to the current Firefly account. */
const TelegramConnectButton = memo(function TelegramConnectButton() {
    const [{ loading: connecting }, connect] = useAsyncFn(async () => {
        try {
            // The bot login leaves the page; come back to this chat afterwards.
            await startThirdPartyAuth(Source.Telegram, { returnPath: `${location.pathname}${location.search}` });
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to connect Telegram</Trans>);
        }
    }, []);

    return (
        <ActionButton size="sm" loading={connecting} onClick={connect}>
            <Trans>Connect Telegram</Trans>
        </ActionButton>
    );
});

interface ChatHistoryDrawerProps {
    open: boolean;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onClose: () => void;
    onExited?: () => void;
    onSelect: (sessionId: string) => void;
    onNewChat: () => void;
    onArchive?: (sessionId: string) => void;
    onRename?: (sessionId: string, title: string) => void;
    /** Opens the full list at `/chat/recents`; the Chats tab then stops at 20 rows. */
    onViewAll?: () => void;
    /** The frame shows a blank chat with no server row yet. */
    isBlankChatActive?: boolean;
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
    onRename,
    onViewAll,
    isBlankChatActive,
}: ChatHistoryDrawerProps) {
    const { patchSessions, archiveSession, deleteSession } = useChatSessionActions({
        activeSessionId,
        onArchive,
        onNewChat,
    });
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
    const connections = useQuery({
        queryKey: ['chat-telegram-connection'],
        queryFn: ({ signal }) => getAllConnections(signal),
        enabled: open,
        meta: { viewerScoped: true },
    });
    const telegramConnected = !!formatAccountFromConnections(SourceInURL.Telegram, connections.data);

    const handleSelect = (sessionId: string) => {
        onClose();
        onSelect(sessionId);
    };

    const handleRename = (sessionId: string, title: string) => {
        patchSessions((s) => (s.sessionId === sessionId ? { ...s, title } : s));
        onRename?.(sessionId, title);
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
            isBlankChatActive={isBlankChatActive}
            streamingSessionId={streamingSessionId}
            onSelect={handleSelect}
            onRename={handleRename}
            onPin={handlePin}
            onArchive={archiveSession}
            onDelete={deleteSession}
            telegramTab
            onViewAll={
                onViewAll
                    ? () => {
                          onClose();
                          onViewAll();
                      }
                    : undefined
            }
            telegramEmpty={
                connections.isFetched && !telegramConnected
                    ? {
                          message: <Trans>No Telegram chats yet</Trans>,
                          description: <Trans>Connect Telegram to chat with Firefly AI there.</Trans>,
                          action: <TelegramConnectButton />,
                      }
                    : undefined
            }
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
        />
    );
});
