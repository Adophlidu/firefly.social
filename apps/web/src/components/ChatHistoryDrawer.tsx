'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Dialog, Transition } from '@headlessui/react';
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Trans } from '@lingui/react/macro';
import { useQueryClient } from '@tanstack/react-query';
import { Fragment, memo } from 'react';

import { type ChatHistoryTimeGroup, groupChatSessions } from '#/helpers/sortChatSessions.js';
import { CHAT_SESSIONS_QUERY_KEY, useChatSessions } from '#/hooks/useChatSessions.js';
import { type ChatSessionRow, deleteChatSession, updateChatSession } from '#/libs/ChatSessionsApi.js';

function ChatHistoryGroupLabel({ group }: { group: ChatHistoryTimeGroup }) {
    switch (group) {
        case 'pinned':
            return <Trans>Pinned</Trans>;
        case 'today':
            return <Trans>Today</Trans>;
        case 'yesterday':
            return <Trans>Yesterday</Trans>;
        case 'previous7Days':
            return <Trans>Previous 7 Days</Trans>;
        case 'previous30Days':
            return <Trans>Previous 30 Days</Trans>;
        case 'older':
            return <Trans>Older</Trans>;
    }
}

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
    const { setRef } = useDisableScrollPassive();
    const queryClient = useQueryClient();
    const { data: sessions, error } = useChatSessions(open);

    const handleSelect = (sessionId: string) => {
        onClose();
        onSelect(sessionId);
    };

    const handleRename = (sessionId: string, title: string) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.map((s) => (s.sessionId === sessionId ? { ...s, title } : s)),
        );
        void updateChatSession(sessionId, { title }).catch(() => {
            // best-effort: a stale title reappearing on next open is an acceptable failure mode
        });
    };

    const handlePin = (sessionId: string, isPinned: boolean) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.map((s) =>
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
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.filter((session) => session.sessionId !== sessionId),
        );
        void updateChatSession(sessionId, { isArchived: true }).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        onArchive?.(sessionId);
    };

    const handleDelete = (sessionId: string) => {
        queryClient.setQueryData<ChatSessionRow[]>(CHAT_SESSIONS_QUERY_KEY, (current) =>
            current?.filter((session) => session.sessionId !== sessionId),
        );
        void deleteChatSession(sessionId).catch(() => {
            // best-effort: the row already left the list; a stale entry reappearing on next open is fine
        });
        if (sessionId === activeSessionId) onNewChat();
    };

    return (
        <Transition.Root show={open} as={Fragment} afterLeave={onExited}>
            <Dialog as="div" className="relative z-modal" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-main/25 backdrop-blur-sm" />
                </Transition.Child>

                <div
                    className="fixed inset-0 flex justify-end"
                    ref={(ref) => {
                        setRef(ref);
                    }}
                >
                    <Transition.Child
                        as={Fragment}
                        enter="transition ease-in-out duration-300 transform"
                        enterFrom="translate-x-full"
                        enterTo="translate-x-0"
                        leave="transition ease-in-out duration-300 transform"
                        leaveFrom="translate-x-0"
                        leaveTo="translate-x-full"
                    >
                        <Dialog.Panel className="flex h-full w-[420px] flex-col border-l border-line bg-primaryBottom md:min-w-[420px]">
                            <div className="flex items-center gap-4 border-b border-line p-4 md:px-6">
                                <Tooltip content="Close" placement="bottom">
                                    <button type="button" onClick={onClose} aria-label="Close">
                                        <XMarkIcon width={20} height={20} className="text-main" />
                                    </button>
                                </Tooltip>
                                <Dialog.Title className="text-lg font-bold text-main">History</Dialog.Title>
                                <button
                                    type="button"
                                    className="ml-auto flex items-center gap-1 rounded-full bg-lightBg px-3 py-1.5 text-sm font-bold text-main"
                                    onClick={() => {
                                        onClose();
                                        onNewChat();
                                    }}
                                >
                                    <PlusIcon width={16} height={16} />
                                    New chat
                                </button>
                            </div>

                            <div className="flex flex-1 flex-col overflow-y-auto">
                                {sessions === undefined && error ? (
                                    <p className="px-6 py-4 text-sm text-danger">
                                        {error instanceof Error ? error.message : 'Failed to load history.'}
                                    </p>
                                ) : sessions === undefined ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <LoadingIcon size={24} className="text-second" />
                                    </div>
                                ) : sessions.length === 0 ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <NoResultsFallback
                                            message={<Trans>There is no data available for display.</Trans>}
                                        />
                                    </div>
                                ) : (
                                    <ul className="flex flex-col p-2">
                                        {groupChatSessions(sessions).map((group) => (
                                            <li key={group.key} className="flex flex-col gap-0.5 pt-3 first:pt-0">
                                                <div className="px-3 py-1 text-xs font-medium tracking-wide text-second">
                                                    <ChatHistoryGroupLabel group={group.key} />
                                                </div>
                                                <ul className="flex flex-col gap-0.5">
                                                    {group.sessions.map((session) => (
                                                        <ChatHistorySessionRow
                                                            key={session.sessionId}
                                                            session={session}
                                                            isActive={session.sessionId === activeSessionId}
                                                            isStreaming={session.sessionId === streamingSessionId}
                                                            onSelect={handleSelect}
                                                            onRename={handleRename}
                                                            onPin={handlePin}
                                                            onArchive={handleArchive}
                                                            onDelete={handleDelete}
                                                        />
                                                    ))}
                                                </ul>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
});
