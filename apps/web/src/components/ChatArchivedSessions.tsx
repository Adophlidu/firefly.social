'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Trans, useLingui } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { memo } from 'react';

import { CHAT_ARCHIVED_SESSIONS_QUERY_KEY, useArchivedChatSessions } from '#/hooks/useChatSessions.js';
import { type ChatSessionRow, deleteChatSession, updateChatSession } from '#/libs/ChatSessionsApi.js';

interface ChatArchivedSessionsProps {
    enabled: boolean;
    activeSessionId: string | null;
    onSelect: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
}

/** The Archived chats section of ChatSettingsModal: open, rename or delete an archived thread. */
export const ChatArchivedSessions = memo(function ChatArchivedSessions({
    enabled,
    activeSessionId,
    onSelect,
    onDelete,
}: ChatArchivedSessionsProps) {
    const { t } = useLingui();
    const queryClient = useQueryClient();
    const { data: sessions, isError, isFetching, refetch } = useArchivedChatSessions(enabled);

    const handleRename = (sessionId: string, title: string) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, (current) =>
            current?.map((s) => (s.sessionId === sessionId ? { ...s, title } : s)),
        );
        void updateChatSession(sessionId, { title }).catch(() => {
            // best-effort: a stale title reappearing on next open is an acceptable failure mode
        });
    };

    const handleDelete = (sessionId: string) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_ARCHIVED_SESSIONS_QUERY_KEY, (current) =>
            current?.filter((session) => session.sessionId !== sessionId),
        );
        void deleteChatSession(sessionId).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        onDelete(sessionId);
    };

    if (sessions === undefined && isError && !isFetching) {
        return (
            <div className="flex flex-col items-center justify-center gap-4 py-10">
                <AlertCircleIcon width={40} height={40} className="text-third" />
                <p className="text-sm font-semibold text-third">
                    <Trans>Failed to load archived chats.</Trans>
                </p>
                <ActionButton size="sm" variant="secondary" onClick={() => void refetch()}>
                    <Trans>Retry</Trans>
                </ActionButton>
            </div>
        );
    }

    if (sessions === undefined) {
        return (
            <div className="flex items-center justify-center py-10">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    if (sessions.length === 0) {
        return (
            <div className="flex items-center justify-center py-10">
                <NoResultsFallback
                    icon={<ArchiveIcon width={40} height={40} className="text-third" />}
                    message={t`No archived chats.`}
                />
            </div>
        );
    }

    return (
        <ul className="-mx-3 flex flex-col gap-0.5 pt-2">
            {sessions.map((session) => (
                <ChatHistorySessionRow
                    key={session.sessionId}
                    // Archived is recency-only; ignore leftover pin flags.
                    session={{ ...session, isPinned: false, pinnedAt: null }}
                    isActive={session.sessionId === activeSessionId}
                    onSelect={onSelect}
                    onRename={handleRename}
                    onDelete={handleDelete}
                />
            ))}
        </ul>
    );
});
