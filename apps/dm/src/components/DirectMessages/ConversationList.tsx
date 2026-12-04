import { useInterval } from '@dimensiondev/hooks/useInterval';
import { ChatAddIcon } from '@dimensiondev/icons/ChatAddIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import { PinIcon } from '@dimensiondev/icons/PinIcon';
import { SearchIcon } from '@dimensiondev/icons/SearchIcon';
import { VolumeOffIcon } from '@dimensiondev/icons/VolumeOffIcon';
import { ContactAvatar } from '@dimensiondev/ui/ContactAvatar';
import { CountBadge } from '@dimensiondev/ui/CountBadge';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadErrorFallback } from '@dimensiondev/ui/LoadErrorFallback';
import { NoResultsFallback } from '@dimensiondev/ui/NoResultsFallback';
import { Skeleton } from '@dimensiondev/ui/Skeleton';
import { cn } from '@dimensiondev/utils/cn';
import { handleTabReselect } from '@dimensiondev/utils/scrollTabListToTop';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useMemo, useRef, useState } from 'react';

import { isHostAvailable, openSidebar } from '#/bridge/host.js';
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
    const listRef = useRef<HTMLDivElement>(null);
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
                        {/* Phones only: /messages has no NavigatorBar, so open the host drawer. */}
                        {isHostAvailable() ? (
                            <IconButton
                                icon={MenuIcon}
                                label={t`Menu`}
                                size="lg"
                                className="shrink-0 text-main md:hidden"
                                onClick={openSidebar}
                            />
                        ) : null}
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
                    <IconButton
                        icon={ChatAddIcon}
                        label={t`New message`}
                        size="lg"
                        className="text-main"
                        onClick={onNewMessage}
                    />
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
                                className={cn('shrink-0 rounded-full text-base font-medium transition-colors', {
                                    'bg-main px-4 py-1.5 text-primaryBottom': isSelected,
                                    'text-second hover:text-main': !isSelected,
                                })}
                                onClick={(event) => {
                                    // The list scrolls in its own box beside the header, not around the tabs.
                                    if (isSelected)
                                        handleTabReselect(event, () =>
                                            listRef.current?.scrollTo({ top: 0, behavior: 'instant' }),
                                        );
                                    else onTabChange(tab.id);
                                }}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>
            </header>

            <div ref={listRef} className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-4">
                {isLoading ? (
                    <div className="space-y-2 px-3 py-2">
                        {Array.from({ length: 5 }, (_, index) => (
                            <Skeleton key={index} className="h-[72px] rounded-lg" />
                        ))}
                    </div>
                ) : error ? (
                    <LoadErrorFallback
                        size="md"
                        className="px-3"
                        message={<Trans>Failed to load messages</Trans>}
                        description={<Trans>Check your connection and try again.</Trans>}
                        onRetry={onRetry}
                    />
                ) : filteredConversations.length ? (
                    <div>
                        {filteredConversations.map((conversation) => {
                            const isActive = activeConversationId === conversation.id;

                            return (
                                <button
                                    key={conversation.id}
                                    type="button"
                                    className={cn(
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
                                                className={cn('truncate text-sm leading-5', {
                                                    'font-semibold text-main': conversation.unreadCount > 0,
                                                    'text-second': conversation.unreadCount === 0,
                                                })}
                                            >
                                                {conversation.preview || <Trans>No messages yet</Trans>}
                                            </span>
                                            <CountBadge count={conversation.unreadCount} />
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                ) : (
                    <NoResultsFallback
                        size="md"
                        className="px-3"
                        icon={<SearchIcon />}
                        message={
                            search.trim() ? (
                                <Trans>No conversations found</Trans>
                            ) : selectedTab === 'hidden' ? (
                                <Trans>No hidden conversations</Trans>
                            ) : selectedTab === 'requests' ? (
                                <Trans>No message requests</Trans>
                            ) : selectedTab === 'unread' ? (
                                <Trans>No unread messages</Trans>
                            ) : (
                                <Trans>No conversations yet</Trans>
                            )
                        }
                        description={
                            search.trim() ? (
                                <Trans>Try another name or start a new conversation.</Trans>
                            ) : selectedTab === 'hidden' ? (
                                <Trans>Conversations you hide will show up here.</Trans>
                            ) : selectedTab === 'requests' ? (
                                <Trans>Message requests from new people will show up here.</Trans>
                            ) : selectedTab === 'unread' ? (
                                <Trans>You are all caught up.</Trans>
                            ) : (
                                <Trans>Start a new conversation to see it here.</Trans>
                            )
                        }
                    />
                )}
            </div>
        </section>
    );
});
