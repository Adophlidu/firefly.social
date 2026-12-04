import { useLocalStorage } from '@dimensiondev/hooks/useLocalStorage';
import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { ChatIcon } from '@dimensiondev/icons/ChatIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { MenuIcon } from '@dimensiondev/icons/MenuIcon';
import type { ChatChannel, ChatMessage, UserMetadata } from '@dimensiondev/orb-chat';
import { isSameDmAccount } from '@dimensiondev/orb-chat';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { resolveInitials } from '@dimensiondev/utils/resolveInitials';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { enqueueMessageFromError, isHostAvailable, openSidebar, requestLogin } from '#/bridge/host.js';
import { ConversationList } from '#/components/DirectMessages/ConversationList.js';
import { ConversationListToggle } from '#/components/DirectMessages/ConversationListToggle.js';
import {
    clearViewedConversationUnread,
    resolveAdjacentConversationIndex,
    resolveConversationState,
    type RetainedConversation,
} from '#/components/DirectMessages/conversationNavigation.js';
import { formatConversationTime } from '#/components/DirectMessages/conversationTime.js';
import {
    clearDmTargetIntent,
    getDmRetainedConversation,
    replaceDmConversationInUrl,
    replaceDmInboxTabInUrl,
} from '#/components/DirectMessages/dmTargetIntent.js';
import { isDmThreadActive, isDmThreadVisible } from '#/components/DirectMessages/messageScroll.js';
import { MessageThread } from '#/components/DirectMessages/MessageThread.js';
import { NewMessageModal } from '#/components/DirectMessages/NewMessageModal.js';
import type { DirectMessageContact, DirectMessageConversation, InboxTab } from '#/components/DirectMessages/types.js';
import { useDebouncedDmSearch } from '#/components/DirectMessages/useDebouncedDmSearch.js';
import {
    mergeDmChannels,
    mergeDmLastMessages,
    useAuthenticatedDmAccount,
    useDmChannels,
    useDmLastMessages,
    useStartDmChat,
} from '#/hooks/useDirectMessages.js';
import { useDmPanelVisibility } from '#/hooks/useDmPanelVisibility.js';
import { useDmRealtime } from '#/hooks/useDmRealtime.js';
import { useDmSearchParams } from '#/hooks/useDmSearchParams.js';

const CONVERSATION_LIST_COLLAPSED_STORAGE_KEY = 'dm-conversation-list-collapsed';

function resolvePicture(profile: UserMetadata | null): string | undefined {
    if (typeof profile?.picture === 'string') return profile.picture;
    return profile?.picture?.url ?? profile?.rawPicture ?? undefined;
}

function toConversation(
    channel: ChatChannel,
    lastMessage: ChatMessage | undefined,
    isRequest: boolean,
): DirectMessageConversation {
    const profile = channel.other_member_profile;
    const name = profile?.name || profile?.handle || channel.name;
    const handle = profile?.handle || profile?.address || '';
    const lastMessageAt = lastMessage?.created_at ?? channel.last_message_at;

    return {
        id: channel.id,
        targetUserId: profile?.address || profile?.id || '',
        name,
        handle,
        initials: resolveInitials(name),
        avatarUrl: resolvePicture(profile),
        preview:
            lastMessage?.content ||
            (lastMessage?.interactive_action_id
                ? t`Payment request`
                : lastMessage?.attachments.length
                  ? t`Media attachment`
                  : ''),
        timestamp: formatConversationTime(lastMessageAt),
        lastMessageAt,
        unreadCount: channel.channel_membership.unread_count,
        lastReadMessageId: channel.channel_membership.last_read_message_id,
        isMuted: channel.channel_membership.is_muted,
        isPinned: channel.channel_membership.is_pinned,
        isHidden: channel.channel_membership.is_hidden,
        isRequest,
    };
}

const SignedOutState = memo(function SignedOutState() {
    return (
        <div className="relative flex size-full flex-col items-center justify-center px-6 text-center">
            {/* Phones only: signed-out /messages has no list header, so mirror ChatAccessGate. */}
            {isHostAvailable() ? (
                <IconButton
                    icon={MenuIcon}
                    label={t`Menu`}
                    size="lg"
                    className="absolute left-4 top-3 z-10 text-main md:hidden"
                    onClick={openSidebar}
                />
            ) : null}
            <div className="grid size-16 place-items-center rounded-full bg-lightBg text-main">
                <MailIcon width={28} height={28} />
            </div>
            <h1 className="mt-5 text-xl font-extrabold text-main">
                <Trans>Sign in to view messages</Trans>
            </h1>
            <p className="mt-2 max-w-sm text-sm leading-6 text-second">
                <Trans>Your messages follow the currently active Lens account.</Trans>
            </p>
            <ActionButton className="mt-6 w-auto flex-none px-5" onClick={() => requestLogin()}>
                <Trans>Sign in with Lens</Trans>
            </ActionButton>
        </div>
    );
});

export const DirectMessages = memo(function DirectMessages() {
    const { targetUserId, channelId: initialConversationId, tab: initialTab, isPanel } = useDmSearchParams();
    const { identity, account, authenticatedAccount } = useAuthenticatedDmAccount();
    const [activeConversationId, setActiveConversationId] = useState<string | undefined>(initialConversationId);
    const [retainedConversation, setRetainedConversation] = useState<RetainedConversation>();
    const [restoredConversation, setRestoredConversation] = useState<RetainedConversation>();
    // Panel mode renders one conversation with no list to go back to, so the thread starts open.
    const [isMobileThreadOpen, setIsMobileThreadOpen] = useState(isPanel || Boolean(initialConversationId));
    const [isNewMessageOpen, setIsNewMessageOpen] = useState(false);
    const [selectedTab, setSelectedTab] = useState<InboxTab>(initialTab);
    const [search, setSearch] = useState('');
    const [startedChannels, setStartedChannels] = useState<ChatChannel[]>([]);
    const lastMessageCacheRef = useRef(new Map<string, ChatMessage>());
    const [isConversationListCollapsedPreference, setIsConversationListCollapsed] = useLocalStorage(
        CONVERSATION_LIST_COLLAPSED_STORAGE_KEY,
        false,
    );
    // The host's floating DM window is one conversation wide, so panel mode always runs collapsed
    // and drops the expand affordance rather than offering a list there is no room for.
    const isConversationListCollapsed = isPanel || isConversationListCollapsedPreference;
    const handledIntentRef = useRef<string | undefined>(undefined);
    const previousAccountRef = useRef<string | undefined>(undefined);
    const isDesktop = useIsMedium();
    const debouncedSearch = useDebouncedDmSearch(search);
    const isRequests = selectedTab === 'requests';
    const channelParams = useMemo(
        () => ({
            type: 'dm' as const,
            ...(selectedTab === 'unread' ? { isUnread: true } : {}),
            ...(debouncedSearch.trim() ? { searchText: debouncedSearch.trim() } : {}),
        }),
        [debouncedSearch, selectedTab],
    );
    const channelsQuery = useDmChannels(authenticatedAccount, channelParams, isRequests);
    const rawChannels = useMemo(
        () => mergeDmChannels(channelsQuery.data?.pages, startedChannels),
        [channelsQuery.data?.pages, startedChannels],
    );
    const channelsWithoutLastMessage = useMemo(
        // Orb may either omit last_message or return it as an explicit null; both mean we need to
        // fetch the preview separately, so treat any missing value the same rather than only undefined.
        () => rawChannels.filter((channel) => !channel.last_message),
        [rawChannels],
    );
    const lastMessages = useDmLastMessages(authenticatedAccount, channelsWithoutLastMessage);
    const resolvedLastMessages = useMemo(
        () => mergeDmLastMessages(rawChannels, lastMessages, lastMessageCacheRef.current),
        [lastMessages, rawChannels],
    );
    useEffect(() => {
        lastMessageCacheRef.current = resolvedLastMessages;
    }, [resolvedLastMessages]);
    const conversations = useMemo(
        () => rawChannels.map((channel) => toConversation(channel, resolvedLastMessages.get(channel.id), isRequests)),
        [isRequests, rawChannels, resolvedLastMessages],
    );
    const { activeConversation, displayedConversations } = useMemo(
        () =>
            resolveConversationState({
                activeConversationId,
                conversations,
                restoredConversation,
                retainedConversation,
                selectedTab,
            }),
        [activeConversationId, conversations, restoredConversation, retainedConversation, selectedTab],
    );
    // A minimized floating window stays mounted, so "on screen" is the host's call, not the DOM's.
    const isPanelVisible = useDmPanelVisibility(isPanel);
    const isThreadVisible = isPanelVisible && isDmThreadVisible(isDesktop, isMobileThreadOpen);
    const isActiveConversationViewed =
        isPanelVisible && isDmThreadActive(Boolean(activeConversation), isDesktop, isMobileThreadOpen);
    const viewedConversationId = isActiveConversationViewed ? activeConversation?.id : undefined;
    useDmRealtime(authenticatedAccount, viewedConversationId);
    const visibleConversations = useMemo(
        () => clearViewedConversationUnread(displayedConversations, viewedConversationId),
        [displayedConversations, viewedConversationId],
    );
    const highlightedConversationId = activeConversation?.id ?? '';
    const startChat = useStartDmChat(authenticatedAccount ?? '__signed-out__');
    const retainStartedChannel = useCallback((channel: ChatChannel) => {
        setStartedChannels((currentChannels) => [
            channel,
            ...currentChannels.filter((currentChannel) => currentChannel.id !== channel.id),
        ]);
    }, []);
    const selectStartedChannel = useCallback(
        (channel: ChatChannel) => {
            retainStartedChannel(channel);
            replaceDmConversationInUrl(channel.id);
            setActiveConversationId(channel.id);
            setIsMobileThreadOpen(true);
        },
        [retainStartedChannel],
    );
    const handleConversationListToggle = useCallback(() => {
        setIsConversationListCollapsed((currentValue) => !currentValue);
    }, [setIsConversationListCollapsed]);
    const conversationListToggle = isPanel ? undefined : handleConversationListToggle;
    const handleTabChange = useCallback((tab: InboxTab) => {
        replaceDmInboxTabInUrl(tab);
        setSelectedTab(tab);
    }, []);
    const handleConversationSelect = useCallback(
        (conversation: DirectMessageConversation) => {
            if (account) {
                replaceDmConversationInUrl(conversation.id, {
                    account,
                    retainedConversation: {
                        conversation: { ...conversation, unreadCount: 0 },
                        tab: selectedTab,
                    },
                });
            }
            setActiveConversationId(conversation.id);
            setRetainedConversation({ conversation, tab: selectedTab });
            setRestoredConversation(undefined);
            setIsMobileThreadOpen(true);
        },
        [account, selectedTab],
    );

    useEffect(() => {
        if (!account) return;
        const previousAccount = previousAccountRef.current;
        previousAccountRef.current = account;
        if (!previousAccount || previousAccount === account) return;

        replaceDmConversationInUrl();
        setActiveConversationId(undefined);
        setRetainedConversation(undefined);
        setRestoredConversation(undefined);
        setIsMobileThreadOpen(false);
        setIsNewMessageOpen(false);
        setStartedChannels([]);
        lastMessageCacheRef.current.clear();
        handledIntentRef.current = undefined;
    }, [account]);

    useEffect(() => {
        if (!account || !initialConversationId) return;
        const restoredConversation = getDmRetainedConversation(account, initialConversationId);
        if (restoredConversation) {
            setRestoredConversation(restoredConversation);
        }
    }, [account, initialConversationId]);

    useEffect(() => {
        if (!authenticatedAccount || !targetUserId || !channelsQuery.isSuccess) return;
        if (isSameDmAccount(authenticatedAccount, targetUserId)) {
            clearDmTargetIntent();
            return;
        }

        const intentKey = `${authenticatedAccount.toLowerCase()}:${targetUserId.toLowerCase()}`;
        if (handledIntentRef.current === intentKey) return;
        handledIntentRef.current = intentKey;

        const existingConversation = conversations.find(
            (conversation) => conversation.targetUserId.toLowerCase() === targetUserId.toLowerCase(),
        );
        if (existingConversation) {
            handleConversationSelect(existingConversation);
            clearDmTargetIntent();
            return;
        }

        void startChat
            .mutateAsync(targetUserId)
            .then((channel) => {
                selectStartedChannel(channel);
                clearDmTargetIntent();
            })
            .catch((error: unknown) => {
                // Deliberately keep the intent marked as handled. `startChat` is a fresh mutation
                // object on every render, so re-arming it here would let this effect fire again
                // immediately — an endless request-and-toast loop whenever Orb is unreachable. One
                // failure, one toast; the user retries by reloading or picking the peer manually.
                enqueueMessageFromError(error, t`Failed to start the conversation.`);
            });
    }, [
        authenticatedAccount,
        channelsQuery.isSuccess,
        conversations,
        handleConversationSelect,
        selectStartedChannel,
        startChat,
        targetUserId,
    ]);

    useEffect(() => {
        // Panel mode is a single conversation with no list behind it: every shortcut here either
        // reveals that list or switches the peer, which would silently desync the host's chrome
        // from the conversation on screen.
        if (isPanel) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target instanceof HTMLElement ? event.target : null;
            const isEditable =
                target?.isContentEditable ||
                target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement;
            const isSearchShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';

            if (isSearchShortcut || (event.key === '/' && !isEditable)) {
                const searchInput = document.querySelector<HTMLInputElement>('#dm-conversation-search');
                if (!searchInput) return;
                event.preventDefault();
                searchInput.focus();
                return;
            }
            if (isEditable || isNewMessageOpen) return;
            if (event.key === 'Escape' && isMobileThreadOpen) {
                setIsMobileThreadOpen(false);
                return;
            }
            if ((event.key !== 'ArrowUp' && event.key !== 'ArrowDown') || !displayedConversations.length) return;
            if (target && target !== document.body && !target.closest('#dm-conversation-list')) return;

            event.preventDefault();
            const currentIndex = displayedConversations.findIndex(
                (conversation) => conversation.id === activeConversationId,
            );
            const direction = event.key === 'ArrowDown' ? 1 : -1;
            const nextIndex = resolveAdjacentConversationIndex(currentIndex, displayedConversations.length, direction);
            const nextConversation = displayedConversations[nextIndex];
            if (nextConversation) handleConversationSelect(nextConversation);
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [
        activeConversationId,
        displayedConversations,
        handleConversationSelect,
        isMobileThreadOpen,
        isNewMessageOpen,
        isPanel,
    ]);

    if (!identity) {
        return (
            <div className="h-dvh min-h-0 w-full overflow-hidden bg-primaryBottom md:border-r md:border-line">
                <SignedOutState />
            </div>
        );
    }

    const handleContactSelect = async (contact: DirectMessageContact) => {
        // Both the search result and existing conversations key targetUserId on the wallet address,
        // so the address match below is the primary path; the handle match is a defensive fallback.
        const contactHandle = contact.handle.trim().toLowerCase();
        const existingConversation = conversations.find(
            (conversation) =>
                conversation.targetUserId.toLowerCase() === contact.targetUserId.toLowerCase() ||
                (Boolean(contactHandle) && conversation.handle.trim().toLowerCase() === contactHandle),
        );
        if (existingConversation) {
            handleConversationSelect(existingConversation);
            setIsNewMessageOpen(false);
            return;
        }

        try {
            const channel = await startChat.mutateAsync(contact.targetUserId);
            selectStartedChannel(channel);
            setIsNewMessageOpen(false);
        } catch (error) {
            enqueueMessageFromError(error, t`Failed to start the conversation.`);
        }
    };

    return (
        <div className="h-dvh min-h-0 w-full overflow-hidden bg-primaryBottom md:border-r md:border-line">
            <div className="flex h-full min-h-0">
                {isPanel ? null : (
                    <div
                        id="dm-conversation-list"
                        inert={isDesktop ? isConversationListCollapsed : false}
                        aria-hidden={isDesktop ? isConversationListCollapsed : false}
                        className={cn(
                            'shrink-0 overflow-hidden transition-[width,opacity] duration-200 ease-out motion-reduce:transition-none',
                            isMobileThreadOpen ? 'hidden md:flex' : 'flex w-full',
                            {
                                'md:pointer-events-none md:w-0 md:opacity-0': isConversationListCollapsed,
                                'md:w-[350px] md:opacity-100': !isConversationListCollapsed,
                            },
                        )}
                    >
                        <ConversationList
                            activeConversationId={highlightedConversationId}
                            conversations={visibleConversations}
                            currentAvatarUrl={identity.profile?.pfp ?? undefined}
                            error={channelsQuery.error}
                            isLoading={channelsQuery.isPending}
                            search={search}
                            selectedTab={selectedTab}
                            onConversationSelect={handleConversationSelect}
                            onNewMessage={() => setIsNewMessageOpen(true)}
                            onRetry={() => void channelsQuery.refetch()}
                            onSearchChange={setSearch}
                            onTabChange={handleTabChange}
                        />
                    </div>
                )}

                <div className={isMobileThreadOpen ? 'flex min-w-0 flex-1' : 'hidden min-w-0 flex-1 md:flex'}>
                    {activeConversation ? (
                        <MessageThread
                            key={`${identity.account}-${activeConversation.id}`}
                            account={identity.account}
                            conversation={activeConversation}
                            currentProfile={identity.profile}
                            isConversationListCollapsed={isConversationListCollapsed}
                            isVisible={isThreadVisible}
                            isActive={isActiveConversationViewed}
                            onBack={isPanel ? undefined : () => setIsMobileThreadOpen(false)}
                            onConversationListToggle={conversationListToggle}
                        />
                    ) : isPanel ? (
                        // The panel always opens on a target: no conversation yet means the channel
                        // is still being resolved or created, and there is no list to fall back on.
                        <div className="grid flex-1 place-items-center">
                            <LoadingIcon size="lg" />
                        </div>
                    ) : (
                        <div className="relative flex flex-1 flex-col items-center justify-center px-6 text-center">
                            {conversationListToggle ? (
                                <ConversationListToggle
                                    className="absolute left-4 top-4"
                                    isCollapsed={isConversationListCollapsed}
                                    onToggle={conversationListToggle}
                                />
                            ) : null}
                            <div className="grid size-16 place-items-center rounded-full bg-fireflyBrand/10 text-fireflyBrand">
                                <ChatIcon variant="filled" width={36} height={36} />
                            </div>
                            <h2 className="mt-4 text-2xl font-semibold leading-9 text-main">
                                <Trans>Start Conversation</Trans>
                            </h2>
                            <p className="mt-1 text-sm text-second">
                                <Trans>Choose from your existing conversations, or start a new one.</Trans>
                            </p>
                            <ActionButton className="mt-8 w-auto flex-none" onClick={() => setIsNewMessageOpen(true)}>
                                <Trans>New Message</Trans>
                            </ActionButton>
                        </div>
                    )}
                </div>
            </div>

            {isPanel ? null : (
                <NewMessageModal
                    account={identity.account}
                    contacts={conversations}
                    open={isNewMessageOpen}
                    onClose={() => setIsNewMessageOpen(false)}
                    onSelect={handleContactSelect}
                />
            )}
        </div>
    );
});
