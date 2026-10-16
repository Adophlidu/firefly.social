import { useInterval } from '@dimensiondev/hooks/useInterval';
import { ChatAddIcon } from '@dimensiondev/icons/ChatAddIcon';
import { PinIcon } from '@dimensiondev/icons/PinIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { classNames } from '@dimensiondev/utils/classNames';
import { formatDmUnreadCount } from '@dimensiondev/utils/formatDmUnreadCount';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo, useState } from 'react';

import { isConversationVisibleInTab } from '#/components/DirectMessages/conversationNavigation.js';
import {
    formatConversationTime,
    getConversationTimeRefreshInterval,
} from '#/components/DirectMessages/conversationTime.js';
import type { DirectMessageConversation, InboxTab } from '#/components/DirectMessages/types.js';

interface ConversationListProps {
    activeConversationId: string;
    conversations: DirectMessageConversation[];
    currentAvatarUrl?: string;
    error: Error | null;
    isLoading: boolean;
    search: string;
    selectedTab: InboxTab;
    onConversationSelect: (conversation: DirectMessageConversation) => void;
    onNewMessage: () => void;
    onRetry: () => void;
    onSearchChange: (value: string) => void;
    onTabChange: (tab: InboxTab) => void;
}

const TABS: Array<{ id: InboxTab; label: React.ReactNode }> = [
    { id: 'all', label: <Trans>All</Trans> },
    { id: 'unread', label: <Trans>Unread</Trans> },
    { id: 'requests', label: <Trans>Requests</Trans> },
    { id: 'hidden', label: <Trans>Hidden</Trans> },
];

export const ConversationList = memo(function ConversationList({
    activeConversationId,
    conversations,
    currentAvatarUrl,
    error,
    isLoading,
    search,
    selectedTab,
    onConversationSelect,
    onNewMessage,
    onRetry,
    onSearchChange,
    onTabChange,
}: ConversationListProps) {
    const [currentTime, setCurrentTime] = useState(Date.now);
    const filteredConversations = useMemo(() => {
        const normalizedSearch = search.trim().toLowerCase();

        return conversations.filter((conversation) => {
            if (!isConversationVisibleInTab(conversation, selectedTab, activeConversationId)) return false;
            if (!normalizedSearch) return true;

            return `${conversation.name} ${conversation.handle} ${conversation.preview}`
                .toLowerCase()
                .includes(normalizedSearch);
        });
    }, [activeConversationId, conversations, search, selectedTab]);
    const timeRefreshInterval = useMemo(
        () =>
            filteredConversations.reduce<number | null>((shortestInterval, conversation) => {
                const interval = getConversationTimeRefreshInterval(conversation.lastMessageAt, currentTime);
                if (interval === null) return shortestInterval;
                return shortestInterval === null ? interval : Math.min(shortestInterval, interval);
            }, null),
        [currentTime, filteredConversations],
    );
    useInterval(() => setCurrentTime(Date.now()), timeRefreshInterval);

    return (
        <section className="flex size-full min-h-0 flex-col bg-primaryBottom md:w-[350px] md:border-r md:border-line">
            <header className="shrink-0">
                <div className="flex h-[60px] items-center justify-between border-b border-line px-4">
                    <div className="flex min-w-0 items-center gap-2">
                        <h1 className="text-xl font-bold leading-6 text-main">
                            <Trans>Messages</Trans>
                        </h1>
                        {currentAvatarUrl ? (
                            // The signed-in user's own 20px chip. A plain <img> rather than
                            // @dimensiondev/ui/ContactAvatar: that component's smallest size is 36px
                            // and it renders initials, neither of which fits this header row.
                            <img
                                src={currentAvatarUrl}
                                alt=""
                                width={20}
                                height={20}
                                className="size-5 shrink-0 rounded-full border border-line object-cover"
                            />
                        ) : null}
                    </div>
                    <button
                        type="button"
                        className="shrink-0 text-main transition-opacity hover:opacity-70"
                        aria-label={t`New message`}
                        onClick={onNewMessage}
                    >
                        <ChatAddIcon width={24} height={24} />
                    </button>
                </div>

                <div className="px-4 pt-4">
                    <label className="flex h-10 items-center gap-2 rounded-xl bg-lightBg px-3 text-second transition-colors focus-within:bg-bg">
                        <SearchIcon width={16} height={16} className="shrink-0" />
                        <input
                            id="dm-conversation-search"
                            aria-keyshortcuts="Control+K Meta+K /"
                            value={search}
                            className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-main outline-none placeholder:text-second focus:ring-0"
                            placeholder={t`Search conversation`}
                            onChange={(event) => onSearchChange(event.target.value)}
                        />
                    </label>
                </div>

                <div className="no-scrollbar flex items-center gap-4 overflow-x-auto p-4" role="tablist">
                    {TABS.map((tab) => {
                        const isSelected = selectedTab === tab.id;

                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isSelected}
                                className={classNames('shrink-0 rounded-full text-base font-medium transition-colors', {
                                    'bg-main px-4 py-1.5 text-primaryBottom': isSelected,
                                    'text-second hover:text-main': !isSelected,
                                })}
                                onClick={() => onTabChange(tab.id)}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </header>

            <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-4">
                {isLoading ? (
                    <div className="space-y-2 px-3 py-2">
                        {Array.from({ length: 5 }, (_, index) => (
                            <div key={index} className="h-[72px] animate-pulse rounded-lg bg-lightBg" />
                        ))}
                    </div>
                ) : error ? (
                    <div className="mx-3 mt-16 flex flex-col items-center text-center">
                        <p className="text-sm font-bold text-main">
                            <Trans>Messages could not be loaded</Trans>
                        </p>
                        <p className="mt-1 max-w-52 text-xs leading-5 text-second">
                            <Trans>Check your connection and try again.</Trans>
                        </p>
                        <button
                            type="button"
                            className="mt-4 rounded-md bg-main px-4 py-2 text-xs font-bold text-primaryBottom"
                            onClick={onRetry}
                        >
                            <Trans>Retry</Trans>
                        </button>
                    </div>
                ) : filteredConversations.length ? (
                    <div>
                        {filteredConversations.map((conversation) => {
                            const isActive = activeConversationId === conversation.id;

                            return (
                                <button
                                    key={conversation.id}
                                    type="button"
                                    className={classNames(
                                        'flex w-full items-center gap-3 overflow-hidden px-4 py-3 text-left transition-colors',
                                        {
                                            'bg-lightBg': isActive,
                                            'hover:bg-lightBg': !isActive,
                                        },
                                    )}
                                    onClick={() => onConversationSelect(conversation)}
                                >
                                    <ContactAvatar {...conversation} />
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center justify-between gap-2">
                                            <span className="flex min-w-0 items-center gap-1.5">
                                                <span className="truncate text-base font-semibold leading-6 text-main">
                                                    {conversation.name}
                                                </span>
                                                {conversation.isMuted ? (
                                                    <VolumeOffIcon
                                                        width={12}
                                                        height={12}
                                                        className="shrink-0 text-second"
                                                    />
                                                ) : null}
                                            </span>
                                            <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-second">
                                                {conversation.isPinned ? (
                                                    <PinIcon
                                                        variant="filled"
                                                        width={12}
                                                        height={12}
                                                        className="shrink-0"
                                                    />
                                                ) : null}
                                                {formatConversationTime(conversation.lastMessageAt) ||
                                                    conversation.timestamp}
                                            </span>
                                        </span>
                                        <span className="mt-0.5 flex items-center justify-between gap-2">
                                            <span
                                                className={classNames('truncate text-sm leading-5', {
                                                    'font-semibold text-main': conversation.unreadCount > 0,
                                                    'text-second': conversation.unreadCount === 0,
                                                })}
                                            >
                                                {conversation.preview || <Trans>No messages yet</Trans>}
                                            </span>
                                            {conversation.unreadCount ? (
                                                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-danger px-1.5 text-xs font-medium text-white">
                                                    {formatDmUnreadCount(conversation.unreadCount)}
                                                </span>
                                            ) : null}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <div className="mx-3 mt-16 flex flex-col items-center text-center">
                        <div className="mb-4 grid size-12 place-items-center rounded-full bg-lightBg text-second">
                            <SearchIcon width={22} height={22} />
                        </div>
                        {search.trim() ? (
                            <>
                                <p className="text-sm font-bold text-main">
                                    <Trans>No conversations found</Trans>
                                </p>
                                <p className="mt-1 max-w-52 text-xs leading-5 text-second">
                                    <Trans>Try another name or start a new conversation.</Trans>
                                </p>
                            </>
                        ) : selectedTab === 'hidden' ? (
                            <>
                                <p className="text-sm font-bold text-main">
                                    <Trans>No hidden conversations</Trans>
                                </p>
                                <p className="mt-1 max-w-52 text-xs leading-5 text-second">
                                    <Trans>Conversations you hide will show up here.</Trans>
                                </p>
                            </>
                        ) : selectedTab === 'requests' ? (
                            <>
                                <p className="text-sm font-bold text-main">
                                    <Trans>No message requests</Trans>
                                </p>
                                <p className="mt-1 max-w-52 text-xs leading-5 text-second">
                                    <Trans>Message requests from new people will show up here.</Trans>
                                </p>
                            </>
                        ) : selectedTab === 'unread' ? (
                            <>
                                <p className="text-sm font-bold text-main">
                                    <Trans>No unread messages</Trans>
                                </p>
                                <p className="mt-1 max-w-52 text-xs leading-5 text-second">
                                    <Trans>You are all caught up.</Trans>
                                </p>
                            </>
                        ) : (
                            <>
                                <p className="text-sm font-bold text-main">
                                    <Trans>No conversations yet</Trans>
                                </p>
                                <p className="mt-1 max-w-52 text-xs leading-5 text-second">
                                    <Trans>Start a new conversation to see it here.</Trans>
                                </p>
                            </>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
});
