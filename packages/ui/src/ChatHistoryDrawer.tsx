'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ClockIcon } from '@dimensiondev/icons/ClockIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { DocumentIcon } from '@dimensiondev/icons/DocumentIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { type ChatHistorySession, ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import {
    type ChatHistoryFile,
    type ChatHistoryFileAction,
    ChatHistoryFileRow,
} from '@dimensiondev/ui/ChatHistoryFileRow';
import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { type ChatHistoryTimeGroup, groupChatSessions } from '@dimensiondev/ui/sortChatSessions';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { Dialog, Transition } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { Fragment, memo, useMemo, useState } from 'react';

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

export interface ChatHistoryFilesProps {
    /** `undefined` while the list loads. */
    items: readonly ChatHistoryFile[] | undefined;
    /** The row whose preview or download is in flight. */
    busy?: { url: string; action: ChatHistoryFileAction } | null;
    onLocate: (file: ChatHistoryFile) => void;
    onPreview: (file: ChatHistoryFile) => void;
    onDownload: (file: ChatHistoryFile) => void;
}

type ChatHistoryTab = 'chats' | 'files';

const ChatHistoryFileList = memo(function ChatHistoryFileList({
    items,
    busy = null,
    onLocate,
    onPreview,
    onDownload,
}: ChatHistoryFilesProps) {
    const { t } = useLingui();
    const groups = useMemo(
        () =>
            items
                ? groupChatSessions(
                      items.map((file) => ({ ...file, isPinned: false, pinnedAt: null, updatedAt: file.createdAt })),
                  )
                : [],
        [items],
    );

    if (items === undefined) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <NoResultsFallback
                    icon={<DocumentIcon width={40} height={40} className="text-third" />}
                    message={t`Files the AI creates in a sandbox will appear here.`}
                />
            </div>
        );
    }

    return (
        <ul className="flex flex-col p-2">
            {groups.map((group) => (
                <li key={group.key} className="flex flex-col gap-0.5 pt-3 first:pt-0">
                    <div className="text-second px-3 py-1 text-xs font-medium tracking-wide">
                        <ChatHistoryGroupLabel group={group.key} />
                    </div>
                    <ul className="flex flex-col gap-0.5">
                        {group.sessions.map((file) => (
                            <ChatHistoryFileRow
                                key={file.url}
                                file={file}
                                busy={busy?.url === file.url ? busy.action : null}
                                onLocate={onLocate}
                                onPreview={onPreview}
                                onDownload={onDownload}
                            />
                        ))}
                    </ul>
                </li>
            ))}
        </ul>
    );
});

export interface ChatHistoryDrawerProps {
    open: boolean;
    onClose: () => void;
    onExited?: () => void;
    onNewChat: () => void;
    /** `undefined` while the first load is in flight. */
    sessions: readonly ChatHistorySession[] | undefined;
    /** The first load failed; shows the load-failed placeholder instead of the list. */
    error?: boolean;
    onRetry?: () => void;
    /** Another page is available; the list footer asks for it when scrolled into view. */
    hasMore?: boolean;
    /** True while a subsequent page is in flight. */
    isLoadingMore?: boolean;
    onLoadMore?: () => void;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onSelect: (sessionId: string) => void;
    onRename: (sessionId: string, title: string) => void;
    onPin: (sessionId: string, isPinned: boolean) => void;
    onArchive: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
    /** Adds a Files tab listing the sandbox files kept in this browser. */
    files?: ChatHistoryFilesProps;
}

export const ChatHistoryDrawer = memo(function ChatHistoryDrawer({
    open,
    onClose,
    onExited,
    onNewChat,
    sessions,
    error = false,
    onRetry,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    activeSessionId,
    streamingSessionId = null,
    onSelect,
    onRename,
    onPin,
    onArchive,
    onDelete,
    files,
}: ChatHistoryDrawerProps) {
    const { t } = useLingui();
    const { setRef } = useDisableScrollPassive();
    const [tab, setTab] = useState<ChatHistoryTab>('chats');
    const showFiles = files !== undefined && tab === 'files';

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
                                    <Trans>History</Trans>
                                </Dialog.Title>
                                <div className="ml-auto flex items-center gap-1">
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

                            {files ? (
                                <UnderlineTabs sticky={false} size="md">
                                    <UnderlineTab active={tab === 'chats'} onClick={() => setTab('chats')}>
                                        <Trans>Chats</Trans>
                                    </UnderlineTab>
                                    <UnderlineTab active={tab === 'files'} onClick={() => setTab('files')}>
                                        <Trans>Files</Trans>
                                    </UnderlineTab>
                                </UnderlineTabs>
                            ) : null}

                            <div className="flex flex-1 flex-col overflow-y-auto">
                                {showFiles ? (
                                    <ChatHistoryFileList {...files} />
                                ) : sessions === undefined && error ? (
                                    <div className="flex flex-1 flex-col items-center justify-center gap-4">
                                        <AlertCircleIcon width={40} height={40} className="text-third" />
                                        <p className="text-third text-sm font-semibold">
                                            <Trans>Failed to load history.</Trans>
                                        </p>
                                        {onRetry ? (
                                            <button
                                                type="button"
                                                className="bg-lightBg text-main rounded-full px-5 py-1 text-sm font-bold"
                                                onClick={onRetry}
                                            >
                                                <Trans>Retry</Trans>
                                            </button>
                                        ) : null}
                                    </div>
                                ) : sessions === undefined ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <LoadingIcon size="lg" className="text-second" />
                                    </div>
                                ) : sessions.length === 0 ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <NoResultsFallback
                                            icon={<ClockIcon width={40} height={40} className="text-third" />}
                                            message={t`There is no data available for display.`}
                                        />
                                    </div>
                                ) : (
                                    <ul className="flex flex-col p-2">
                                        {groupChatSessions(sessions).map((group) => (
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
                                                            onPin={onPin}
                                                            onArchive={onArchive}
                                                            onDelete={onDelete}
                                                        />
                                                    ))}
                                                </ul>
                                            </li>
                                        ))}
                                        {hasMore && onLoadMore ? (
                                            <li>
                                                <ElementAnchor
                                                    className="h-8"
                                                    callback={() => {
                                                        if (!isLoadingMore) onLoadMore();
                                                    }}
                                                >
                                                    {isLoadingMore ? (
                                                        <LoadingIcon size="sm" className="text-second" />
                                                    ) : null}
                                                </ElementAnchor>
                                            </li>
                                        ) : null}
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
