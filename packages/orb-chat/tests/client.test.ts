import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createOrbChatClient, type OrbChatClient } from '#/client.js';
import { DmAuthenticationError } from '#/errors.js';

const account = '0x1234';

const fetchMock = vi.fn();
const getTokenMock = vi.fn();
const refreshTokenMock = vi.fn();

function jsonResponse(payload: unknown, status = 200) {
    return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
}

/** The request the client is expected to send for a given bearer token, timeout signal included. */
function requestFor(body: unknown, token = 'lens-access-token') {
    return {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-access-token': `Bearer ${token}` },
        body: typeof body === 'string' ? body : JSON.stringify(body),
        signal: expect.any(AbortSignal),
    };
}

let client: OrbChatClient;

describe('Orb chat client', () => {
    beforeEach(() => {
        fetchMock.mockReset();
        // The host resolves the token for the requested account and returns null when none matches.
        getTokenMock
            .mockReset()
            .mockImplementation((requested: string) =>
                requested.toLowerCase() === account.toLowerCase() ? 'lens-access-token' : null,
            );
        // The refresh mirrors that: a host cannot renew a session it does not have (exactly what
        // apps/web's wiring does), so an account mismatch stays unrecoverable.
        refreshTokenMock
            .mockReset()
            .mockImplementation((requested: string) =>
                requested.toLowerCase() === account.toLowerCase() ? 'refreshed-token' : null,
            );
        client = createOrbChatClient({
            getToken: getTokenMock,
            refreshToken: refreshTokenMock,
            fetch: fetchMock,
        });
    });

    it('uses the token from the host and unwraps channel items', async () => {
        const channel = { id: 'channel-1', name: 'Alice' };
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { items: [channel] } }));

        await expect(client.getChatChannels(account, { cursor: 20, limit: 10, type: 'dm' })).resolves.toMatchObject([
            channel,
        ]);
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/get-chat-channels',
            requestFor({ cursor: 20, limit: 10, type: 'dm' }),
        );
    });

    it('posts to a custom proxy base url', async () => {
        const scopedClient = createOrbChatClient({
            getToken: getTokenMock,
            refreshToken: refreshTokenMock,
            fetch: fetchMock,
            baseUrl: '/dm/api/orb/chat',
        });
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { items: [] } }));

        await scopedClient.getChatChannels(account);

        expect(fetchMock).toHaveBeenCalledWith('/dm/api/orb/chat/get-chat-channels', expect.anything());
    });

    it('backfills a missing channel_membership so downstream reads never crash', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { id: 'channel-3', name: 'Bob' } }));

        const channel = await client.getChatChannel(account, 'channel-3');

        expect(channel?.channel_membership).toMatchObject({
            unread_count: 0,
            is_muted: false,
            is_pinned: false,
            last_read_message_id: null,
        });
    });

    it('gets an existing DM channel by the other Lens account', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { id: 'channel-4', name: 'Alice' } }));

        await expect(client.getChatChannelByUser(account, ' 0xAbCd ')).resolves.toMatchObject({ id: 'channel-4' });
        expect(fetchMock).toHaveBeenCalledWith('/api/orb/chat/get-chat-channel', requestFor({ otherUserId: '0xabcd' }));
    });

    it('returns null when the other Lens account has no DM channel', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: null }));

        await expect(client.getChatChannelByUser(account, '0xabcd')).resolves.toBeNull();
    });

    it('rejects a request when its query account is no longer active', async () => {
        await expect(client.getChatChannels('0xdifferent')).rejects.toBeInstanceOf(DmAuthenticationError);
        // The host is still asked to renew — only a refresh that yields nothing counts as signed out.
        expect(refreshTokenMock).toHaveBeenCalledOnce();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('renews a blank token before giving up, then replays the request', async () => {
        getTokenMock.mockReturnValue('');
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { items: [] } }));

        await expect(client.getChatChannels(account)).resolves.toEqual([]);
        expect(refreshTokenMock).toHaveBeenCalledOnce();
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/get-chat-channels',
            requestFor({ cursor: 0, limit: 20 }, 'refreshed-token'),
        );
    });

    it('raises an auth error when a blank token cannot be renewed', async () => {
        getTokenMock.mockReturnValue('');
        refreshTokenMock.mockResolvedValue(null);

        await expect(client.getChatChannels(account)).rejects.toBeInstanceOf(DmAuthenticationError);
        expect(refreshTokenMock).toHaveBeenCalledOnce();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('hands the host the very auth error it is about to throw', async () => {
        const seen: DmAuthenticationError[] = [];
        const notifyingClient = createOrbChatClient({
            getToken: getTokenMock,
            refreshToken: refreshTokenMock,
            fetch: fetchMock,
            onAuthError: (error) => seen.push(error),
        });

        const thrown = await notifyingClient.getChatChannels('0xdifferent').catch((error: unknown) => error);

        expect(thrown).toBeInstanceOf(DmAuthenticationError);
        // The callback runs first and receives the same instance, so a host can act before unwinding.
        expect(seen).toEqual([thrown]);
    });

    it('accepts the channel id returned at the top level', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', channelId: 'channel-2' }));

        await expect(client.createChat(account, ' 0xC5B11b782856bd04B1441fF11C9f5B564C077c97 ')).resolves.toBe(
            'channel-2',
        );
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/create-chat',
            requestFor({ targetUserId: '0xc5b11b782856bd04b1441ff11c9f5b564c077c97' }),
        );
    });

    it('rejects creating a chat with the active account before sending a request', async () => {
        await expect(client.createChat(account, ' 0X1234 ')).rejects.toMatchObject({
            message: 'Cannot send message to self',
            route: 'create-chat',
        });
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('normalizes the legacy author field in messages', async () => {
        const author = { address: '0xabcd', name: 'Alice', handle: 'alice' };
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                status: 'SUCCESS',
                data: {
                    items: [
                        {
                            id: 'message-1',
                            channel_id: 'channel-1',
                            author_id: '0xabcd',
                            author,
                            content: 'Hello',
                            attachments: [],
                        },
                    ],
                },
            }),
        );

        const [message] = await client.getChatMessages(account, { channelId: 'channel-1' });
        expect(message?.author_profile).toEqual(author);
    });

    it('normalizes the latest message returned with a channel', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                status: 'SUCCESS',
                data: {
                    items: [
                        {
                            id: 'channel-1',
                            last_message: {
                                id: 'message-1',
                                author: { address: '0xabcd', name: 'Alice', handle: 'alice' },
                            },
                        },
                    ],
                },
            }),
        );

        const [channel] = await client.getChatChannels(account);

        expect(channel?.last_message?.author_profile).toMatchObject({ address: '0xabcd' });
        expect(channel?.last_message?.attachments).toEqual([]);
    });

    it('normalizes missing attachments in a sent message', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                status: 'SUCCESS',
                data: { id: 'message-2', channel_id: 'channel-1', author_id: account, content: 'Hello' },
            }),
        );

        const message = await client.sendMessage(account, {
            channelId: 'channel-1',
            content: 'Hello',
            messageId: 'message-2',
        });

        expect(message?.attachments).toEqual([]);
    });

    it('loads an interactive action through the authenticated DM proxy', async () => {
        const detail = { amount: 1, currencySymbol: 'GHO', status: 'PENDING', message: null };
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: detail }));

        await expect(client.getInteractiveAction(account, 'tip-1')).resolves.toEqual(detail);
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/get-interactive-action',
            requestFor({ interactiveActionId: 'tip-1' }),
        );
    });

    it('creates an authenticated realtime session', async () => {
        const session = {
            token: 'chat-token',
            supabaseUrl: 'https://project.supabase.co',
            supabaseAnonKey: 'anon-key',
        };
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: session }));

        await expect(client.createChatRealtimeSession(account)).resolves.toEqual(session);
        expect(fetchMock).toHaveBeenCalledWith('/api/orb/chat/create-chat-realtime-session', requestFor('{}'));
    });

    it('rejects an incomplete realtime session', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { token: 'chat-token' } }));

        await expect(client.createChatRealtimeSession(account)).rejects.toMatchObject({
            route: 'create-chat-realtime-session',
        });
    });

    it('creates and completes a direct tip interactive action', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { id: 'tip-1' } }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS' }));

        const interactiveActionId = await client.createDirectTipInteractiveAction(account, {
            targetUserId: '0xrecipient',
            amount: 1.5,
            currency: '0xtoken',
            currencySymbol: 'TOKEN',
            chainId: 1,
            message: 'Thanks',
        });
        await client.completeInteractiveAction(account, interactiveActionId);

        expect(interactiveActionId).toBe('tip-1');
        expect(fetchMock).toHaveBeenNthCalledWith(
            1,
            '/api/orb/chat/interactive-actions',
            requestFor({
                task: 'create',
                type: 'DIRECT_TIP',
                targetUserId: '0xrecipient',
                amount: 1.5,
                currency: '0xtoken',
                currencySymbol: 'TOKEN',
                chainId: 1,
                metadata: { source: 'messageInChat', message: 'Thanks' },
                availability: 'PUBLIC',
            }),
        );
        expect(fetchMock).toHaveBeenNthCalledWith(
            2,
            '/api/orb/chat/interactive-actions',
            requestFor({ task: 'edit', interactiveActionId: 'tip-1', status: 'COMPLETED' }),
        );
    });

    it('rejects a direct tip action response without an id', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: {} }));

        await expect(
            client.createDirectTipInteractiveAction(account, {
                targetUserId: '0xrecipient',
                amount: 1,
                currency: '0xtoken',
                currencySymbol: 'TOKEN',
                chainId: 1,
            }),
        ).rejects.toMatchObject({ route: 'interactive-actions' });
    });

    it('forwards media attachments when sending a message', async () => {
        const attachment = {
            __typename: 'MediaImage' as const,
            id: 'image-1',
            index: 0,
            item: 'https://s3.example/image.png',
            raw: 'https://s3.example/image.png',
            type: 'image/png',
        };
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                status: 'SUCCESS',
                data: {
                    id: 'message-with-image',
                    channel_id: 'channel-1',
                    author_id: account,
                    attachments: [attachment],
                },
            }),
        );

        await client.sendMessage(account, {
            channelId: 'channel-1',
            messageId: 'message-with-image',
            attachments: [attachment],
        });

        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/send-message',
            requestFor({
                sendFcm: true,
                channelId: 'channel-1',
                messageId: 'message-with-image',
                attachments: [attachment],
            }),
        );
    });

    it('refreshes the token and retries once when Orb reports expired auth', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'FAILED', msg: 'Expired auth token' }))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { items: [] } }));

        await expect(client.getChatChannels(account)).resolves.toEqual([]);
        expect(refreshTokenMock).toHaveBeenCalledOnce();
        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/orb/chat/get-chat-channels',
            expect.objectContaining({
                headers: { 'Content-Type': 'application/json', 'x-access-token': 'Bearer refreshed-token' },
            }),
        );
    });

    it('refreshes the token and retries once when the proxy answers 401', async () => {
        fetchMock
            .mockResolvedValueOnce(jsonResponse({ status: 'FAILED', msg: 'Unauthorized' }, 401))
            .mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { items: [] } }));

        await expect(client.getChatChannels(account)).resolves.toEqual([]);
        expect(refreshTokenMock).toHaveBeenCalledOnce();
        expect(fetchMock).toHaveBeenLastCalledWith(
            '/api/orb/chat/get-chat-channels',
            expect.objectContaining({
                headers: { 'Content-Type': 'application/json', 'x-access-token': 'Bearer refreshed-token' },
            }),
        );
    });

    it('raises an auth error when Orb reports expired auth and the refresh fails', async () => {
        fetchMock.mockImplementation(() => jsonResponse({ status: 'FAILED', msg: 'Expired auth token' }));
        refreshTokenMock.mockResolvedValue(null);

        await expect(client.getChatChannels(account)).rejects.toBeInstanceOf(DmAuthenticationError);
        expect(refreshTokenMock).toHaveBeenCalledOnce();
        // No retry request is issued because the refresh produced no token.
        expect(fetchMock).toHaveBeenCalledOnce();
    });

    it('raises an auth error when a retried request still returns expired auth', async () => {
        fetchMock.mockImplementation(() => jsonResponse({ status: 'FAILED', msg: 'Expired auth token' }));

        await expect(client.getChatChannels(account)).rejects.toBeInstanceOf(DmAuthenticationError);
        // Initial request plus one retry, then the auth error surfaces instead of a generic failure.
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('surfaces a non-auth transport failure as-is', async () => {
        fetchMock.mockImplementation(() => jsonResponse({ status: 'FAILED' }, 500));

        await expect(client.getChatChannels(account)).rejects.toMatchObject({ status: 500 });
        expect(refreshTokenMock).not.toHaveBeenCalled();
        expect(fetchMock).toHaveBeenCalledOnce();
    });

    it('carries the failing response body into the error and the logger', async () => {
        const logger = { warn: vi.fn(), error: vi.fn() };
        const loggingClient = createOrbChatClient({
            getToken: getTokenMock,
            refreshToken: refreshTokenMock,
            fetch: fetchMock,
            logger,
        });
        fetchMock.mockImplementation(() => new Response('upstream exploded', { status: 502 }));

        await expect(loggingClient.getChatChannels(account)).rejects.toMatchObject({
            status: 502,
            text: 'upstream exploded',
        });
        expect(logger.error).toHaveBeenCalledWith(
            '[orb-chat] request failed',
            expect.objectContaining({ status: 502 }),
            expect.objectContaining({ status: 502, text: 'upstream exploded' }),
        );
    });

    it('truncates an oversized error body', async () => {
        fetchMock.mockImplementation(() => new Response('x'.repeat(5000), { status: 500 }));

        const error = await client.getChatChannels(account).catch((reason: unknown) => reason);

        expect(error).toMatchObject({ status: 500 });
        // 2048 characters plus the ellipsis that marks the cut.
        expect((error as { text: string }).text).toHaveLength(2049);
    });

    it('aborts a request that never answers', async () => {
        const impatientClient = createOrbChatClient({
            getToken: getTokenMock,
            refreshToken: refreshTokenMock,
            fetch: fetchMock,
            timeoutMs: 5,
        });
        fetchMock.mockImplementation(
            (_url: string, init: RequestInit) =>
                new Promise((_resolve, reject) => {
                    init.signal?.addEventListener('abort', () => reject(init.signal?.reason));
                }),
        );

        await expect(impatientClient.getChatChannels(account)).rejects.toMatchObject({ name: 'TimeoutError' });
    });

    it('omits the abort signal when the timeout is disabled', async () => {
        const patientClient = createOrbChatClient({
            getToken: getTokenMock,
            refreshToken: refreshTokenMock,
            fetch: fetchMock,
            timeoutMs: 0,
        });
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: { items: [] } }));

        await patientClient.getChatChannels(account);

        const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(init.signal).toBeUndefined();
    });

    it('normalizes Orb profile search results', async () => {
        fetchMock.mockResolvedValueOnce(
            jsonResponse({
                status: 'SUCCESS',
                data: {
                    items: [
                        {
                            id: account.toUpperCase(),
                            metadata: { handle: 'self', name: 'Current user', address: account },
                        },
                        {
                            // Orb's search returns the wallet address as both `id` and `metadata.address`.
                            id: '0xc5b11b782856bd04b1441ff11c9f5b564c077c97',
                            metadata: {
                                handle: 'alice',
                                name: 'Alice',
                                address: '0xc5b11b782856bd04b1441ff11c9f5b564c077c97',
                                picture: { url: 'https://images.example/alice.png' },
                            },
                        },
                        { id: '0x0000000000000000000000000000000000000000', metadata: { name: 'Ignored' } },
                    ],
                },
            }),
        );

        await expect(client.searchProfiles(account, 'ali')).resolves.toEqual({
            items: [
                {
                    id: '0xc5b11b782856bd04b1441ff11c9f5b564c077c97',
                    handle: 'alice',
                    name: 'Alice',
                    avatar: 'https://images.example/alice.png',
                },
            ],
            nextCursor: undefined,
        });
    });

    it('uses Orb page info for profile search pagination', async () => {
        const items = Array.from({ length: 10 }, (_, index) => ({
            id: index === 0 ? account : `0x${index}`,
            metadata: { handle: `user-${index}`, address: index === 0 ? account : `0x${index}` },
        }));
        fetchMock.mockResolvedValueOnce(
            jsonResponse({ status: 'SUCCESS', data: { items, pageInfo: { next: '20', prev: '0' } } }),
        );

        const result = await client.searchProfiles(account, 'user', '10');

        expect(result.items).toHaveLength(9);
        expect(result.nextCursor).toBe('20');
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/search',
            requestFor({
                query: 'user',
                searchType: 'USER',
                limit: 10,
                cursor: '10',
                sortFilter: 'RELEVANT',
                thumbnailDimension: 128,
            }),
        );
    });

    it('marks a message as read', async () => {
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS' }));

        await expect(client.markMessageAsRead(account, 'channel-1', 'message-1')).resolves.toBeUndefined();
        expect(fetchMock).toHaveBeenCalledWith(
            '/api/orb/chat/mark-message-as-read',
            requestFor({ channelId: 'channel-1', messageId: 'message-1' }),
        );
    });

    it('reads the channel counters', async () => {
        const counters = {
            total_unread_count: 3,
            total_channels_count: 2,
            total_unread_channels_count: 1,
            total_unread_dms_count: 1,
            total_unread_clubs_count: 0,
            requests_count: 0,
        };
        fetchMock.mockResolvedValueOnce(jsonResponse({ status: 'SUCCESS', data: counters }));

        await expect(client.getChannelCounters(account)).resolves.toEqual(counters);
        expect(fetchMock).toHaveBeenCalledWith('/api/orb/chat/get-channel-counters', requestFor({}));
    });
});
