'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ArchiveIcon } from '@dimensiondev/icons/ArchiveIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { type ChatHistorySession, ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { type ChatHistoryTimeGroup, groupChatSessions } from '@dimensiondev/ui/sortChatSessions';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { Dialog, Transition } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { Fragment, memo, useEffect, useState } from 'react';

import { IconButton } from '#/IconButton.js';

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

export interface ChatHistoryDrawerProps {
    open: boolean;
    onClose: () => void;
    onExited?: () => void;
    onNewChat: () => void;
    /** `undefined` while the first load is in flight. */
    sessions: readonly ChatHistorySession[] | undefined;
    /**
     * Archived threads. `undefined` while loading; the archive header control
     * only shows when this is a non-empty array.
     */
    archivedSessions?: readonly ChatHistorySession[] | undefined;
    /** The first load failed; shows the load-failed placeholder instead of the list. */
    error?: boolean;
    /** Load failure for the archived list (only while viewing archived). */
    archivedError?: boolean;
    onRetry?: () => void;
    onRetryArchived?: () => void;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onSelect: (sessionId: string) => void;
    onRename: (sessionId: string, title: string) => void;
    onPin: (sessionId: string, isPinned: boolean) => void;
    onArchive: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
}

export const ChatHistoryDrawer = memo(function ChatHistoryDrawer({
    open,
    onClose,
    onExited,
    onNewChat,
    sessions,
    archivedSessions,
    error = false,
    archivedError = false,
    onRetry,
    onRetryArchived,
    activeSessionId,
    streamingSessionId = null,
    onSelect,
    onRename,
    onPin,
    onArchive,
    onDelete,
}: ChatHistoryDrawerProps) {
    const { t } = useLingui();
    const { setRef } = useDisableScrollPassive();
    const [view, setView] = useState<'active' | 'archived'>('active');
    const showingArchived = view === 'archived';
    const hasArchived = (archivedSessions?.length ?? 0) > 0;
    const listSessions = showingArchived ? archivedSessions : sessions;
    const listError = showingArchived ? archivedError : error;
    const listRetry = showingArchived ? onRetryArchived : onRetry;

    useEffect(() => {
        if (!open) setView('active');
    }, [open]);

    // Last archived row deleted while viewing — fall back to the active list.
    useEffect(() => {
        if (showingArchived && archivedSessions !== undefined && archivedSessions.length === 0) {
            setView('active');
        }
    }, [showingArchived, archivedSessions]);

    return (
        <Transition.Root show={open} as={Fragment} afterLeave={onExited}>
            <Dialog as="div" className="z-modal relative" onClose={onClose}>
                <Transition.Child
                    as={Fragment}
                    enter="transition-opacity ease-linear duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="transition-opacity ease-linear duration-300"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    {/* Same bg-main/25 dimming as Modal / SideBarForMobile; backdrop-blur-sm
                        matches the closest full-screen analog, FireflyWallet's mobile drawer. */}
                    <div className="bg-main/25 fixed inset-0 backdrop-blur-sm" />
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
                        <Dialog.Panel className="border-line bg-primaryBottom flex h-full w-[420px] flex-col border-l md:min-w-[420px]">
                            <div className="border-line flex items-center gap-4 border-b p-4 md:px-6">
                                <Tooltip content={t`Close`} placement="bottom">
                                    <IconButton
                                        icon={CloseIcon}
                                        label={t`Close`}
                                        className="text-main"
                                        onClick={onClose}
                                    />
                                </Tooltip>
                                <Dialog.Title className="text-main text-lg font-bold">
                                    {showingArchived ? <Trans>Archived</Trans> : <Trans>History</Trans>}
                                </Dialog.Title>
                                <div className="ml-auto flex items-center gap-1">
                                    {hasArchived || showingArchived ? (
                                        <Tooltip
                                            content={showingArchived ? t`History` : t`Archived`}
                                            placement="bottom"
                                        >
                                            <IconButton
                                                icon={showingArchived ? ClockIcon : ArchiveIcon}
                                                label={showingArchived ? t`History` : t`Archived`}
                                                className="text-main"
                                                onClick={() =>
                                                    setView((current) =>
                                                        current === 'archived' ? 'active' : 'archived',
                                                    )
                                                }
                                            />
                                        </Tooltip>
                                    ) : null}
                                    <Tooltip content={t`New chat`} placement="bottom">
                                        <IconButton
                                            icon={EditSquareIcon}
                                            label={t`New chat`}
                                            className="text-main"
                                            onClick={() => {
                                                onClose();
                                                onNewChat();
                                            }}
                                        />
                                    </Tooltip>
                                </div>
                            </div>

                            <div className="flex flex-1 flex-col overflow-y-auto">
                                {listSessions === undefined && listError ? (
                                    <div className="flex flex-1 flex-col items-center justify-center gap-4">
                                        <AlertCircleIcon width={40} height={40} className="text-third" />
                                        <p className="text-third text-sm font-semibold">
                                            {showingArchived ? (
                                                <Trans>Failed to load archived chats.</Trans>
                                            ) : (
                                                <Trans>Failed to load history.</Trans>
                                            )}
                                        </p>
                                        {listRetry ? (
                                            <button
                                                type="button"
                                                className="bg-lightBg text-main rounded-full px-5 py-1 text-sm font-bold"
                                                onClick={listRetry}
                                            >
                                                <Trans>Retry</Trans>
                                            </button>
                                        ) : null}
                                    </div>
                                ) : listSessions === undefined ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <LoadingIcon size="lg" className="text-second" />
                                    </div>
                                ) : listSessions.length === 0 ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <NoResultsFallback
                                            icon={
                                                showingArchived ? (
                                                    <ArchiveIcon width={40} height={40} className="text-third" />
                                                ) : (
                                                    <ClockIcon width={40} height={40} className="text-third" />
                                                )
                                            }
                                            message={
                                                showingArchived
                                                    ? t`No archived chats.`
                                                    : t`There is no data available for display.`
                                            }
                                        />
                                    </div>
                                ) : (
                                    <ul className="flex flex-col p-2">
                                        {groupChatSessions(
                                            // Archived is recency-only — ignore leftover pin flags so a
                                            // "Pinned" section never appears next to History's pin groups.
                                            showingArchived
                                                ? listSessions.map((session) => ({
                                                      ...session,
                                                      isPinned: false,
                                                      pinnedAt: null,
                                                  }))
                                                : listSessions,
                                        ).map((group) => (
                                            <li key={group.key} className="flex flex-col gap-0.5 pt-3 first:pt-0">
                                                <div className="text-second px-3 py-1 text-xs font-medium tracking-wide">
                                                    <ChatHistoryGroupLabel group={group.key} />
                                                </div>
                                                <ul className="flex flex-col gap-0.5">
                                                    {group.sessions.map((session) => (
                                                        <ChatHistorySessionRow
                                                            key={session.sessionId}
                                                            session={session}
                                                            isActive={session.sessionId === activeSessionId}
                                                            isStreaming={session.sessionId === streamingSessionId}
                                                            onSelect={onSelect}
                                                            onRename={onRename}
                                                            onPin={showingArchived ? undefined : onPin}
                                                            onArchive={showingArchived ? undefined : onArchive}
                                                            onDelete={onDelete}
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
