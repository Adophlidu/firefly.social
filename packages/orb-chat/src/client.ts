import { createDeduplicatedFetch } from '@dimensiondev/utils/createDeduplicatedFetch';

import {
    CHAT_CHANNEL_PAGE_LIMIT,
    CHAT_MESSAGE_PAGE_LIMIT,
    CHAT_PROFILE_SEARCH_PAGE_LIMIT,
    DEFAULT_REQUEST_TIMEOUT_MS,
    ORB_CHAT_PROXY_BASE_URL,
} from '#/constants.js';
import { ChatApiError, DmAuthenticationError, OrbChatError } from '#/errors.js';
import { isSameDmAccount } from '#/isSameDmAccount.js';
import { type OrbChatFetch, type OrbChatLogger, postJson } from '#/transport.js';
import type {
    ChannelCounters,
    ChannelMembership,
    ChatChannel,
    ChatEnvelope,
    ChatItemsPage,
    ChatMessage,
    ChatRealtimeSession,
    CreateDirectTipInput,
    GetChannelsParams,
    GetMessagesParams,
    InteractiveActionDetail,
    MentionResult,
    SendMessageInput,
    UserMetadata,
} from '#/types.js';

export interface OrbChatClientOptions {
    /**
     * Resolve the bearer token for `account`. Return null when no session matches that account; the
     * client then gives {@link OrbChatClientOptions.refreshToken} one chance to produce a token
     * before raising a {@link DmAuthenticationError}.
     */
    getToken: (account: string) => string | null | Promise<string | null>;
    /**
     * Force a token renewal for `account` and resolve the fresh token, or null when it cannot be
     * renewed. Called at most once per request — on an expired-auth response, or when `getToken`
     * yields nothing.
     */
    refreshToken: (account: string) => string | null | Promise<string | null>;
    /**
     * Notified right before an authentication failure propagates to the caller, with the very error
     * that is about to be thrown.
     *
     * This is the re-login hook for a host that cannot renew the session on its own: the standalone
     * DM app reaches the Lens/Privy refresh through a bridge RPC, and uses this callback to ask its
     * host to sign in again when that bridge cannot deliver a token.
     */
    onAuthError?: (error: DmAuthenticationError) => void;
    /** Optional diagnostics sink for failed requests and unrecoverable auth failures. */
    logger?: OrbChatLogger;
    /** Base path of the host app's DM proxy route. Defaults to `/api/orb/chat`. */
    baseUrl?: string;
    /**
     * Abort a request that has not answered within this many milliseconds. Defaults to
     * {@link DEFAULT_REQUEST_TIMEOUT_MS}; pass 0 to disable the timeout entirely.
     */
    timeoutMs?: number;
    /** Transport override, mainly for tests and non-browser hosts. Defaults to the global fetch. */
    fetch?: OrbChatFetch;
}

export interface SearchProfilesResult {
    items: MentionResult[];
    nextCursor?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value && typeof value === 'object' && !Array.isArray(value));

const stringOrNull = (value: unknown) => (typeof value === 'string' && value ? value : null);
const normalizeLensAccount = (value: string) => value.trim().toLowerCase();

const isExpiredAuthMessage = (message: string | undefined) =>
    /expired auth|unauthorized|unauthenticated|invalid token|token expired/i.test(message ?? '');

function normalizeChatMessage(message: ChatMessage): ChatMessage {
    const rawMessage = message as ChatMessage & {
        attachments?: ChatMessage['attachments'];
        author?: UserMetadata;
    };
    const messageWithAuthor =
        !message.author_profile && rawMessage.author ? { ...message, author_profile: rawMessage.author } : message;
    return { ...messageWithAuthor, attachments: rawMessage.attachments ?? [] };
}

// Some Orb endpoints (notably get-chat-channel for a freshly created 1:1 chat) can return a channel
// without a channel_membership object. Downstream code dereferences it unconditionally, so guarantee
// the shape at the boundary with a neutral default rather than scattering null-guards everywhere.
const EMPTY_CHANNEL_MEMBERSHIP: ChannelMembership = {
    id: '',
    channel_id: '',
    user_id: null,
    role: '',
    status: '',
    is_pinned: false,
    is_muted: false,
    is_hidden: false,
    is_marked_as_spam: false,
    chat_request_type: null,
    unread_count: 0,
    last_read_message_id: null,
    created_at: '',
    updated_at: '',
};

function normalizeChatChannel(channel: ChatChannel): ChatChannel {
    const rawChannel = channel as ChatChannel & { channel_membership?: ChannelMembership | null };
    return {
        ...channel,
        channel_membership: rawChannel.channel_membership ?? EMPTY_CHANNEL_MEMBERSHIP,
        last_message: channel.last_message ? normalizeChatMessage(channel.last_message) : channel.last_message,
    };
}

function parseMention(item: unknown): MentionResult | null {
    const record = isRecord(item) ? item : null;
    const metadata = isRecord(record?.metadata) ? record.metadata : null;
    const handle = stringOrNull(metadata?.handle);
    if (!record || !handle) return null;

    const picture = metadata?.picture;
    const avatar = typeof picture === 'string' ? picture : isRecord(picture) ? stringOrNull(picture.url) : null;

    return {
        id: stringOrNull(record.id) ?? stringOrNull(metadata?.address) ?? handle,
        handle,
        name: stringOrNull(metadata?.name),
        avatar,
    };
}

function unwrapChatEnvelope<T>(route: string, payload: ChatEnvelope<T>): T | undefined {
    if (payload.status === 'FAILED') throw new ChatApiError(payload.msg ?? `${route} failed`, route);
    return payload.data;
}

export interface OrbChatClient {
    getChatChannels: (account: string, params?: GetChannelsParams) => Promise<ChatChannel[]>;
    getChatChannel: (account: string, channelId: string) => Promise<ChatChannel | null>;
    getChatChannelByUser: (account: string, otherUserId: string) => Promise<ChatChannel | null>;
    getChatMessages: (account: string, params: GetMessagesParams) => Promise<ChatMessage[]>;
    getChannelCounters: (account: string) => Promise<ChannelCounters | null>;
    createChatRealtimeSession: (account: string) => Promise<ChatRealtimeSession>;
    getInteractiveAction: (account: string, interactiveActionId: string) => Promise<InteractiveActionDetail | null>;
    createDirectTipInteractiveAction: (account: string, input: CreateDirectTipInput) => Promise<string>;
    completeInteractiveAction: (account: string, interactiveActionId: string) => Promise<void>;
    createChat: (account: string, targetUserId: string) => Promise<string>;
    sendMessage: (account: string, input: SendMessageInput) => Promise<ChatMessage | null>;
    markMessageAsRead: (account: string, channelId: string, messageId: string) => Promise<void>;
    searchProfiles: (account: string, query: string, cursor?: string) => Promise<SearchProfilesResult>;
    resolveDmChannel: (account: string, targetAccount: string) => Promise<ChatChannel>;
}

/**
 * Build an Orb DM client bound to a host-supplied session.
 *
 * The package owns the endpoints, payload shapes and the 401 → refresh → replay-once policy; the
 * host owns where the token lives and how it is renewed, which it supplies through `getToken` and
 * `refreshToken`. That split is what lets apps/web (Lens session in local storage) and a standalone
 * DM app (same-origin storage plus a bridge RPC) share one implementation.
 */
export function createOrbChatClient(options: OrbChatClientOptions): OrbChatClient {
    const baseUrl = options.baseUrl ?? ORB_CHAT_PROXY_BASE_URL;
    const timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    const fetchImpl: OrbChatFetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));

    function raiseAuthError(message: string): never {
        const error = new DmAuthenticationError(message);
        options.onAuthError?.(error);
        throw error;
    }

    // Renew the token once and replay the request. If the retry is spent or the refresh fails, raise
    // an auth error so the UI surfaces the dead session instead of a generic failure.
    async function renewExpiredSession<T>(
        account: string,
        action: string,
        body: Record<string, unknown>,
        hasRetried: boolean,
        reason: 'expired' | 'missing' = 'expired',
    ): Promise<ChatEnvelope<T>> {
        if (!hasRetried) {
            const refreshedToken = await options.refreshToken(account);
            if (refreshedToken) return postOrb<T>(account, action, body, refreshedToken);
            options.logger?.warn?.('[orb-chat] the session could not be refreshed', { account, action, reason });
        }
        raiseAuthError(reason === 'missing' ? 'No active session for the requested account.' : 'The session expired.');
    }

    async function postOrb<T>(
        account: string,
        action: string,
        body: Record<string, unknown>,
        // Present only on the replay after a refresh; carries the freshly minted token.
        refreshedToken?: string,
    ): Promise<ChatEnvelope<T>> {
        const hasRetried = refreshedToken !== undefined;
        const token = refreshedToken ?? (await options.getToken(account));
        // A missing or blank token can also mean a half-written session, which one renewal repairs.
        // Only a refresh that yields nothing in turn counts as "signed out".
        if (!token) return renewExpiredSession<T>(account, action, body, hasRetried, 'missing');

        const accessToken = `Bearer ${token.replace(/^Bearer\s+/iu, '')}`;

        try {
            const payload = await postJson<ChatEnvelope<T>>(fetchImpl, {
                url: `${baseUrl}/${action}`,
                accessToken,
                body: JSON.stringify(body),
                timeoutMs,
                logger: options.logger,
            });

            if (payload.status === 'FAILED' && isExpiredAuthMessage(payload.msg)) {
                return renewExpiredSession<T>(account, action, body, hasRetried);
            }

            return payload;
        } catch (error) {
            if (error instanceof OrbChatError && error.status === 401) {
                return renewExpiredSession<T>(account, action, body, hasRetried);
            }
            throw error;
        }
    }

    async function getChatChannels(account: string, params: GetChannelsParams = {}): Promise<ChatChannel[]> {
        const { cursor = 0, limit = CHAT_CHANNEL_PAGE_LIMIT, ...rest } = params;
        const payload = await postOrb<ChatItemsPage<ChatChannel>>(account, 'get-chat-channels', {
            cursor,
            limit,
            ...rest,
        });
        return (unwrapChatEnvelope('get-chat-channels', payload)?.items ?? []).map(normalizeChatChannel);
    }

    async function getChatChannel(account: string, channelId: string): Promise<ChatChannel | null> {
        const payload = await postOrb<ChatChannel>(account, 'get-chat-channel', { channelId });
        const channel = unwrapChatEnvelope('get-chat-channel', payload);
        return channel ? normalizeChatChannel(channel) : null;
    }

    async function getChatChannelByUser(account: string, otherUserId: string): Promise<ChatChannel | null> {
        const payload = await postOrb<ChatChannel>(account, 'get-chat-channel', {
            otherUserId: normalizeLensAccount(otherUserId),
        });
        const channel = unwrapChatEnvelope('get-chat-channel', payload);
        return channel ? normalizeChatChannel(channel) : null;
    }

    async function getChatMessages(account: string, params: GetMessagesParams): Promise<ChatMessage[]> {
        const { channelId, cursor = 0, limit = CHAT_MESSAGE_PAGE_LIMIT } = params;
        const payload = await postOrb<ChatItemsPage<ChatMessage>>(account, 'get-chat-messages', {
            channelId,
            cursor,
            limit,
        });
        return (unwrapChatEnvelope('get-chat-messages', payload)?.items ?? []).map(normalizeChatMessage);
    }

    async function getChannelCounters(account: string): Promise<ChannelCounters | null> {
        const payload = await postOrb<ChannelCounters>(account, 'get-channel-counters', {});
        return unwrapChatEnvelope('get-channel-counters', payload) ?? null;
    }

    async function createChatRealtimeSession(account: string): Promise<ChatRealtimeSession> {
        const payload = await postOrb<ChatRealtimeSession>(account, 'create-chat-realtime-session', {});
        const session = unwrapChatEnvelope('create-chat-realtime-session', payload);
        if (!session?.token || !session.supabaseUrl || !session.supabaseAnonKey) {
            throw new ChatApiError(
                'create-chat-realtime-session returned an invalid session',
                'create-chat-realtime-session',
            );
        }
        return session;
    }

    async function getInteractiveAction(
        account: string,
        interactiveActionId: string,
    ): Promise<InteractiveActionDetail | null> {
        const payload = await postOrb<InteractiveActionDetail | null>(account, 'get-interactive-action', {
            interactiveActionId,
        });
        return unwrapChatEnvelope('get-interactive-action', payload) ?? null;
    }

    async function createDirectTipInteractiveAction(account: string, input: CreateDirectTipInput): Promise<string> {
        const { message, ...tip } = input;
        const payload = await postOrb<{ id?: string }>(account, 'interactive-actions', {
            task: 'create',
            type: 'DIRECT_TIP',
            ...tip,
            metadata: {
                source: 'messageInChat',
                message: message ?? '',
            },
            availability: 'PUBLIC',
        });
        const data = unwrapChatEnvelope('interactive-actions', payload);
        const interactiveActionId = data?.id;
        if (!interactiveActionId) throw new ChatApiError('interactive-actions returned no id', 'interactive-actions');
        return interactiveActionId;
    }

    async function completeInteractiveAction(account: string, interactiveActionId: string): Promise<void> {
        const payload = await postOrb(account, 'interactive-actions', {
            task: 'edit',
            interactiveActionId,
            status: 'COMPLETED',
        });
        unwrapChatEnvelope('interactive-actions', payload);
    }

    async function createChat(account: string, targetUserId: string): Promise<string> {
        if (isSameDmAccount(account, targetUserId)) {
            throw new ChatApiError('Cannot send message to self', 'create-chat');
        }

        const payload = await postOrb<{ channelId?: string }>(account, 'create-chat', {
            targetUserId: normalizeLensAccount(targetUserId),
        });
        unwrapChatEnvelope('create-chat', payload);
        const channelId = payload.channelId ?? payload.data?.channelId;
        if (!channelId) throw new ChatApiError('create-chat returned no channelId', 'create-chat');
        return channelId;
    }

    async function sendMessage(account: string, input: SendMessageInput): Promise<ChatMessage | null> {
        const payload = await postOrb<ChatMessage>(account, 'send-message', { sendFcm: true, ...input });
        const message = unwrapChatEnvelope('send-message', payload);
        return message ? normalizeChatMessage(message) : null;
    }

    async function markMessageAsRead(account: string, channelId: string, messageId: string): Promise<void> {
        const payload = await postOrb(account, 'mark-message-as-read', { channelId, messageId });
        unwrapChatEnvelope('mark-message-as-read', payload);
    }

    async function searchProfiles(account: string, query: string, cursor = '0'): Promise<SearchProfilesResult> {
        const payload = await postOrb<ChatItemsPage<unknown>>(account, 'search', {
            query,
            searchType: 'USER',
            limit: CHAT_PROFILE_SEARCH_PAGE_LIMIT,
            cursor,
            sortFilter: 'RELEVANT',
            thumbnailDimension: 128,
        });
        const page = unwrapChatEnvelope('search', payload);
        const items = page?.items ?? [];

        return {
            items: items
                .map(parseMention)
                .filter((item): item is MentionResult => item !== null && !isSameDmAccount(account, item.id)),
            nextCursor: page?.pageInfo?.next ?? undefined,
        };
    }

    async function getOrCreateDmChannel(account: string, targetAccount: string): Promise<ChatChannel> {
        const existingChannel = await getChatChannelByUser(account, targetAccount);
        if (existingChannel) return existingChannel;

        const channelId = await createChat(account, targetAccount);
        const channel = await getChatChannel(account, channelId);
        if (!channel) throw new ChatApiError('get-chat-channel returned no channel', 'get-chat-channel');
        return channel;
    }

    // Opening the same conversation from two places at once must not create two channels, so
    // concurrent resolutions for one account pair share a single in-flight promise.
    const deduplicateChannelResolution = createDeduplicatedFetch<ChatChannel>();

    function resolveDmChannel(account: string, targetAccount: string): Promise<ChatChannel> {
        const key = `${normalizeLensAccount(account)}:${normalizeLensAccount(targetAccount)}`;
        return deduplicateChannelResolution(key, () => getOrCreateDmChannel(account, targetAccount));
    }

    return {
        getChatChannels,
        getChatChannel,
        getChatChannelByUser,
        getChatMessages,
        getChannelCounters,
        createChatRealtimeSession,
        getInteractiveAction,
        createDirectTipInteractiveAction,
        completeInteractiveAction,
        createChat,
        sendMessage,
        markMessageAsRead,
        searchProfiles,
        resolveDmChannel,
    };
}
