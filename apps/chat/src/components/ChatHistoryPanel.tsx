'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Dialog, Transition } from '@headlessui/react';
import { PlusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { Trans, useLingui } from '@lingui/react/macro';
import { useRouter } from 'next/navigation.js';
import { Fragment, memo, useEffect, useState } from 'react';

import { type ChatSessionRow, deleteSession, listSessions, updateSession } from '#/lib/api.js';
import { type ChatHistoryTimeGroup, groupChatSessions } from '#/lib/sortChatSessions.js';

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
    const { setRef } = useDisableScrollPassive();
    const router = useRouter();
    const [sessions, setSessions] = useState<ChatSessionRow[] | null>(cachedSessions);
    const [error, setError] = useState<string | null>(null);
    const groupLabels: Record<ChatHistoryTimeGroup, string> = {
        pinned: t`Pinned`,
        today: t`Today`,
        yesterday: t`Yesterday`,
        previous7Days: t`Previous 7 Days`,
        previous30Days: t`Previous 30 Days`,
        older: t`Older`,
    };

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
    }, [open]);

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
        <Transition.Root show={open} as={Fragment} afterLeave={onExited}>
            <Dialog as="div" className="relative z-50" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    {/* Same bg-main/25 dimming as every other Firefly dialog (packages/ui's shared
                        Modal, SideBarForMobile); backdrop-blur-sm added on top to match the closest
                        full-screen analog, FireflyWallet's mobile drawer scrim. */}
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
                                <Tooltip content={t`Close`} placement="bottom">
                                    <button type="button" onClick={onClose} aria-label={t`Close`}>
                                        <XMarkIcon width={20} height={20} className="text-main" />
                                    </button>
                                </Tooltip>
                                <Dialog.Title className="text-lg font-bold text-main">
                                    <Trans>History</Trans>
                                </Dialog.Title>
                                <button
                                    type="button"
                                    className="ml-auto flex items-center gap-1 rounded-full bg-lightBg px-3 py-1.5 text-sm font-bold text-main"
                                    onClick={() => {
                                        onClose();
                                        onNewChat();
                                    }}
                                >
                                    <PlusIcon width={16} height={16} />
                                    <Trans>New chat</Trans>
                                </button>
                            </div>

                            <div className="flex flex-1 flex-col overflow-y-auto">
                                {error ? (
                                    <p className="px-6 py-4 text-sm text-danger">{error}</p>
                                ) : sessions === null ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <LoadingIcon size={24} className="text-second" />
                                    </div>
                                ) : sessions.length === 0 ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <NoResultsFallback message={t`There is no data available for display.`} />
                                    </div>
                                ) : (
                                    <ul className="flex flex-col p-2">
                                        {groupChatSessions(sessions).map((group) => (
                                            <li key={group.key} className="flex flex-col gap-0.5 pt-3 first:pt-0">
                                                <div className="px-3 pb-1 text-xs font-medium tracking-wide text-second">
                                                    {groupLabels[group.key]}
                                                </div>
                                                <ul className="flex flex-col gap-0.5">
                                                    {group.sessions.map((session) => (
                                                        <ChatHistorySessionRow
                                                            key={session.sessionId}
                                                            session={session}
                                                            isActive={session.sessionId === activeSessionId}
                                                            isStreaming={session.sessionId === streamingSessionId}
                                                            onSelect={openSession}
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
