'use client';

import ChatHistoryEmptyIcon from '@dimensiondev/assets/chat-history-empty.svg';
import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { EditSquareIcon } from '@dimensiondev/icons/EditSquareIcon';
import { type ChatHistorySession, ChatHistorySessionRow } from '@dimensiondev/ui/ChatHistorySessionRow';
import { ElementAnchor } from '@dimensiondev/ui/ElementAnchor';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { type ChatHistoryTimeGroup, groupChatSessions, sortChatSessions } from '@dimensiondev/ui/sortChatSessions';
import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { UnderlineTab, UnderlineTabs } from '@dimensiondev/ui/UnderlineTabs';
import { Dialog, Transition } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { Fragment, memo, type ReactNode, useMemo, useState } from 'react';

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

type ChatHistoryTab = 'chats' | 'bookmarks' | 'telegram';

/** Id of the local row the Chats tab pins for a blank chat; never sent to the server. */
const BLANK_CHAT_SESSION_ID = '__blank_chat__';

function noop() {}

/** Rows the Chats tab shows when it links to a full list through `onViewAll`. */
export const CHAT_HISTORY_DRAWER_LIMIT = 20;

/** One paged thread list: the Chats tab, or the Bookmarks tab. */
export interface ChatHistorySessionsProps {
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
}

interface ChatHistoryRowHandlers {
    activeSessionId: string | null;
    streamingSessionId: string | null;
    onSelect: (sessionId: string) => void;
    onRename: (sessionId: string, title: string) => void;
    onPin: (sessionId: string, isPinned: boolean) => void;
    onArchive: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
}

const ChatHistorySessionList = memo(function ChatHistorySessionList({
    sessions,
    error = false,
    onRetry,
    hasMore = false,
    isLoadingMore = false,
    onLoadMore,
    empty,
    showChannelIcon = true,
    loadMoreKey,
    onViewAll,
    ...rowHandlers
}: ChatHistorySessionsProps &
    ChatHistoryRowHandlers & {
        empty: ReactNode;
        showChannelIcon?: boolean;
        loadMoreKey?: number;
        /** Caps the list at CHAT_HISTORY_DRAWER_LIMIT rows and ends it with a View all link. */
        onViewAll?: () => void;
    }) {
    if (sessions === undefined && error) {
        return <LoadErrorFallback size="md" fill message={<Trans>Failed to load history</Trans>} onRetry={onRetry} />;
    }

    if (sessions === undefined) {
        return (
            <div className="flex flex-1 items-center justify-center">
                <LoadingIcon size="lg" className="text-second" />
            </div>
        );
    }

    const viewAllButton = onViewAll ? (
        <button
            type="button"
            className="text-second hover:text-main px-3 py-2 text-left text-sm font-medium transition-colors"
            onClick={onViewAll}
        >
            <Trans>View all</Trans>
        </button>
    ) : null;

    if (sessions.length === 0) {
        return (
            <div className="flex flex-1 flex-col items-center justify-center">
                {empty}
                {viewAllButton}
                {hasMore && onLoadMore ? (
                    <ElementAnchor
                        key={loadMoreKey}
                        callback={() => {
                            if (!isLoadingMore) onLoadMore();
                        }}
                    >
                        {isLoadingMore ? <LoadingIcon size="sm" className="text-second" /> : null}
                    </ElementAnchor>
                ) : null}
            </div>
        );
    }

    const { activeSessionId, streamingSessionId, ...handlers } = rowHandlers;
    const visibleSessions = onViewAll ? sortChatSessions(sessions).slice(0, CHAT_HISTORY_DRAWER_LIMIT) : sessions;
    // A capped list pages only until it can fill its rows.
    const canLoadMore = hasMore && !!onLoadMore && (!onViewAll || sessions.length < CHAT_HISTORY_DRAWER_LIMIT);
    return (
        <ul className="flex flex-col p-2">
            {groupChatSessions(visibleSessions).map((group) => (
                <li key={group.key} className="flex flex-col gap-0.5 pt-5 first:pt-1">
                    <div className="text-third px-3 pb-1 text-[11px] font-semibold uppercase leading-4 tracking-wider">
                        <ChatHistoryGroupLabel group={group.key} />
                    </div>
                    <ul className="flex flex-col gap-0.5">
                        {group.sessions.map((session) => (
                            <ChatHistorySessionRow
                                key={session.sessionId}
                                session={session}
                                isActive={session.sessionId === activeSessionId}
                                isStreaming={session.sessionId === streamingSessionId}
                                {...handlers}
                                showChannelIcon={showChannelIcon}
                            />
                        ))}
                    </ul>
                </li>
            ))}
            {canLoadMore ? (
                <li>
                    {/* A filtered list can stay shorter than the viewport, so the anchor never
                        leaves view and would not ask again. Remounting it per loaded page re-arms it. */}
                    <ElementAnchor
                        key={loadMoreKey}
                        className="h-8"
                        callback={() => {
                            if (!isLoadingMore) onLoadMore?.();
                        }}
                    >
                        {isLoadingMore ? <LoadingIcon size="sm" className="text-second" /> : null}
                    </ElementAnchor>
                </li>
            ) : null}
            {viewAllButton ? <li className="flex flex-col pt-1">{viewAllButton}</li> : null}
        </ul>
    );
});

export interface ChatHistoryDrawerProps extends ChatHistorySessionsProps {
    open: boolean;
    onClose: () => void;
    onExited?: () => void;
    onNewChat: () => void;
    activeSessionId: string | null;
    streamingSessionId?: string | null;
    onSelect: (sessionId: string) => void;
    onRename: (sessionId: string, title: string) => void;
    onPin: (sessionId: string, isPinned: boolean) => void;
    onArchive: (sessionId: string) => void;
    onDelete: (sessionId: string) => void;
    /** Adds a Bookmarks tab: the bookmarked threads, grouped and paged like Chats. */
    bookmarks?: ChatHistorySessionsProps;
    /**
     * Adds a Telegram tab after Bookmarks. Its rows are the `sessions` whose channel
     * is `"telegram"`. Those rows are left out of Chats and Bookmarks, page with Chats,
     * and omit the channel badge.
     */
    telegramTab?: boolean;
    /** Replaces the Telegram tab's empty placeholder text and adds an action, such as a connect prompt. */
    telegramEmpty?: { message: ReactNode; description?: ReactNode; action?: ReactNode };
    /** Caps the Chats tab at CHAT_HISTORY_DRAWER_LIMIT rows and ends it with a View all link to the full list. */
    onViewAll?: () => void;
    /** The open thread is a blank chat the server has no row for yet; the Chats tab pins a local one, marked active. */
    isBlankChatActive?: boolean;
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
    bookmarks,
    telegramTab = false,
    telegramEmpty,
    onViewAll,
    isBlankChatActive = false,
}: ChatHistoryDrawerProps) {
    const { t } = useLingui();
    const { setRef } = useDisableScrollPassive();
    const [tab, setTab] = useState<ChatHistoryTab>('chats');
    const blankChatTitle = t`New chat`;
    const blankChatSession = useMemo<ChatHistorySession>(
        () => ({
            sessionId: BLANK_CHAT_SESSION_ID,
            title: blankChatTitle,
            isPinned: false,
            pinnedAt: null,
            updatedAt: new Date().toISOString(),
        }),
        [blankChatTitle],
    );
    const rowHandlers: ChatHistoryRowHandlers = {
        activeSessionId,
        streamingSessionId,
        onSelect,
        onRename,
        onPin,
        onArchive,
        onDelete,
    };
    const showTabs = Boolean(bookmarks) || telegramTab;
    const telegramSessions = telegramTab ? sessions?.filter((session) => session.channel === 'telegram') : undefined;
    const chatSessions = telegramTab ? sessions?.filter((session) => session.channel !== 'telegram') : sessions;
    const bookmarkList = bookmarks
        ? {
              ...bookmarks,
              sessions: telegramTab
                  ? bookmarks.sessions?.filter((session) => session.channel !== 'telegram')
                  : bookmarks.sessions,
          }
        : undefined;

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
                            <div className="flex items-center gap-4 p-4 md:px-6">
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

                            {showTabs ? (
                                <UnderlineTabs sticky={false} size="md">
                                    <UnderlineTab active={tab === 'chats'} onClick={() => setTab('chats')}>
                                        <Trans>Chats</Trans>
                                    </UnderlineTab>
                                    {bookmarks ? (
                                        <UnderlineTab active={tab === 'bookmarks'} onClick={() => setTab('bookmarks')}>
                                            <Trans>Bookmarks</Trans>
                                        </UnderlineTab>
                                    ) : null}
                                    {telegramTab ? (
                                        <UnderlineTab active={tab === 'telegram'} onClick={() => setTab('telegram')}>
                                            <Trans>Telegram</Trans>
                                        </UnderlineTab>
                                    ) : null}
                                </UnderlineTabs>
                            ) : null}

                            <div className="flex flex-1 flex-col overflow-y-auto">
                                {tab === 'telegram' && telegramTab ? (
                                    <ChatHistorySessionList
                                        sessions={telegramSessions}
                                        error={error}
                                        onRetry={onRetry}
                                        hasMore={hasMore}
                                        isLoadingMore={isLoadingMore}
                                        onLoadMore={onLoadMore}
                                        loadMoreKey={sessions?.length}
                                        showChannelIcon={false}
                                        {...rowHandlers}
                                        empty={
                                            <NoResultsFallback
                                                size="md"
                                                illustration={ChatHistoryEmptyIcon}
                                                message={telegramEmpty?.message ?? t`No Telegram chats yet`}
                                                description={
                                                    telegramEmpty
                                                        ? telegramEmpty.description
                                                        : t`Telegram chats will appear here.`
                                                }
                                                action={telegramEmpty?.action}
                                            />
                                        }
                                    />
                                ) : tab === 'bookmarks' && bookmarkList ? (
                                    <ChatHistorySessionList
                                        {...bookmarkList}
                                        {...rowHandlers}
                                        loadMoreKey={telegramTab ? bookmarks?.sessions?.length : undefined}
                                        empty={
                                            <NoResultsFallback
                                                size="md"
                                                illustration={ChatHistoryEmptyIcon}
                                                message={t`No bookmarks yet`}
                                                description={t`Chats you bookmark will appear here.`}
                                            />
                                        }
                                    />
                                ) : (
                                    <>
                                        {isBlankChatActive ? (
                                            <ul className="px-2 pt-2">
                                                <ChatHistorySessionRow
                                                    session={blankChatSession}
                                                    isActive
                                                    onSelect={onClose}
                                                    onRename={noop}
                                                    onDelete={noop}
                                                />
                                            </ul>
                                        ) : null}
                                        <ChatHistorySessionList
                                            sessions={chatSessions}
                                            error={error}
                                            onRetry={onRetry}
                                            hasMore={hasMore}
                                            isLoadingMore={isLoadingMore}
                                            onLoadMore={onLoadMore}
                                            loadMoreKey={telegramTab ? sessions?.length : undefined}
                                            onViewAll={onViewAll}
                                            {...rowHandlers}
                                            empty={
                                                <NoResultsFallback
                                                    size="md"
                                                    illustration={ChatHistoryEmptyIcon}
                                                    message={t`No chats yet`}
                                                />
                                            }
                                        />
                                    </>
                                )}
                            </div>
                        </Dialog.Panel>
                    </Transition.Child>
                </div>
            </Dialog>
        </Transition.Root>
    );
});
