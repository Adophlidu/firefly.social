import { afterEach, describe, expect, it, vi } from 'vitest';

import { BskyClient, BskyXrpcError } from '#/providers/bsky/BskyClient.js';
import { createBskyPublicAgent, createBskySessionAgent } from '#/providers/bsky/createBskyAgent.js';

const mocks = vi.hoisted(() => ({
    session: {
        did: 'did:plc:viewer',
        serviceUrl: 'https://entry.example',
        sessionPayload: { accessJwt: 'old', refreshJwt: 'refresh' },
    },
    refresh: vi.fn(),
}));
vi.mock('@tanstack/react-query', () => ({ isServer: false }));
vi.mock('#/helpers/getSessionFromStorage.js', () => ({ getSessionFromStorage: () => mocks.session }));
vi.mock('#/providers/bsky/getPdsServiceUrlFromSession.js', () => ({
    getPdsServiceUrlFromSession: () => new URL('https://pds.example'),
}));
vi.mock('#/providers/bsky/refreshBskySession.js', () => ({ refreshBskySession: () => mocks.refresh() }));
vi.mock('#/helpers/updateCurrentSessionToStorage.js', () => ({
    updateCurrentSessionToStorage: (_source: unknown, value: typeof mocks.session) => {
        mocks.session = value;
    },
}));
vi.mock('#/helpers/dispatchCustomEvents.js', () => ({ dispatchCustomEvent: vi.fn() }));

const json = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
afterEach(() => vi.restoreAllMocks());

describe('native Bsky XRPC transport', () => {
    it('reads public profiles directly, preserving repeated parameters and cancellation', async () => {
        const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ profiles: [{ did: 'did:plc:alice' }] }));
        const controller = new AbortController();
        const response = await createBskyPublicAgent('https://public.api.bsky.app').getProfiles(
            { actors: ['did:plc:alice', 'did:plc:bob'] },
            { signal: controller.signal },
        );
        expect(response.data.profiles).toHaveLength(1);
        expect(String(fetch.mock.calls[0][0])).toBe(
            'https://public.api.bsky.app/xrpc/app.bsky.actor.getProfiles?actors=did%3Aplc%3Aalice&actors=did%3Aplc%3Abob',
        );
        expect(fetch.mock.calls[0][1]?.signal).toBe(controller.signal);
        const headers = new Headers(fetch.mock.calls[0][1]?.headers);
        expect(headers.has('authorization')).toBe(false);
        expect(headers.has('X-Platform-Token')).toBe(false);
    });
    it('keeps caller headers and routes credentials to the current PDS', async () => {
        const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ actors: [] }));
        await createBskySessionAgent().app.bsky.unspecced.getSuggestedUsers(
            { limit: 2 },
            { headers: { 'X-Bsky-Topics': 'art,music', 'atproto-proxy': 'did:web:example#view' } },
        );
        const request = fetch.mock.calls[0][0] as Request;
        expect(request.url).toBe('https://pds.example/xrpc/app.bsky.unspecced.getSuggestedUsers?limit=2');
        expect(request.headers.get('authorization')).toBe('Bearer old');
        expect(request.headers.get('X-Bsky-Topics')).toBe('art,music');
        expect(request.headers.get('atproto-proxy')).toBe('did:web:example#view');
    });
    it('refreshes an expired token and retries the same direct request', async () => {
        mocks.session.sessionPayload.accessJwt = 'old';
        mocks.refresh.mockResolvedValue({
            ...mocks.session,
            sessionPayload: { accessJwt: 'new', refreshJwt: 'refresh-new' },
        });
        const fetch = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(json({ error: 'ExpiredToken' }, 400))
            .mockResolvedValueOnce(json({ feed: [{ post: { uri: 'at://post' } }] }));
        const result = await createBskySessionAgent().getTimeline({ limit: 3 });
        expect(result.data.feed).toHaveLength(1);
        expect(fetch).toHaveBeenCalledTimes(2);
        expect((fetch.mock.calls[1][0] as Request).headers.get('authorization')).toBe('Bearer new');
        expect((fetch.mock.calls[1][0] as Request).url).toBe((fetch.mock.calls[0][0] as Request).url);
    });
    it('sends session creation and refresh directly to the chosen entryway', async () => {
        const fetch = vi
            .spyOn(globalThis, 'fetch')
            .mockImplementation(async () =>
                json({ did: 'did:plc:viewer', accessJwt: 'access', refreshJwt: 'refresh' }),
            );
        const client = createBskyPublicAgent('https://custom.example');
        await client.com.atproto.server.createSession({ identifier: 'alice.test', password: 'test-password' });
        await client.com.atproto.server.refreshSession(undefined, { headers: { authorization: 'Bearer refresh' } });
        expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
            'https://custom.example/xrpc/com.atproto.server.createSession',
            'https://custom.example/xrpc/com.atproto.server.refreshSession',
        ]);
        expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({
            identifier: 'alice.test',
            password: 'test-password',
        });
        expect(new Headers(fetch.mock.calls[1][1]?.headers).get('authorization')).toBe('Bearer refresh');
    });
    it('sends blob bytes directly and preserves the blob JSON for record writes', async () => {
        const blob = { $type: 'blob', ref: { $link: 'bafy-test' }, mimeType: 'image/png', size: 3 };
        const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ blob }));
        const bytes = new Blob(['png'], { type: 'image/png' });
        const result = await createBskyPublicAgent('https://pds.example').uploadBlob(bytes);
        expect(fetch.mock.calls[0][1]?.body).toBe(bytes);
        expect(new Headers(fetch.mock.calls[0][1]?.headers).get('content-type')).toBe('image/png');
        expect(JSON.parse(JSON.stringify(result.data.blob))).toEqual(blob);
    });
    it('handles empty procedure responses and retains XRPC error codes', async () => {
        const fetch = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(new Response(null, { status: 200 }))
            .mockResolvedValueOnce(json({ error: 'BlockedActor', message: 'Blocked' }, 400));
        const client = createBskyPublicAgent('https://pds.example');
        expect((await client.app.bsky.actor.putPreferences({ preferences: [] })).success).toBe(true);
        await expect(client.getAuthorFeed({ actor: 'alice.test' })).rejects.toMatchObject({
            status: 400,
            error: 'BlockedActor',
            message: 'Blocked',
        });
        expect(fetch).toHaveBeenCalledTimes(2);
    });
    it('does not overwrite a profile when reading the existing record fails', async () => {
        const transport = vi.fn().mockResolvedValue(json({ error: 'InternalServerError' }, 500));
        const update = vi.fn();
        const client = new BskyClient({ did: 'did:plc:viewer', fetchHandler: transport });
        await expect(client.upsertProfile(update)).rejects.toBeInstanceOf(BskyXrpcError);
        expect(update).not.toHaveBeenCalled();
        expect(transport).toHaveBeenCalledTimes(1);
    });
    it('rereads a profile after a swap conflict and preserves concurrent fields', async () => {
        const transport = vi
            .fn()
            .mockResolvedValueOnce(
                json({
                    cid: 'old-cid',
                    value: { $type: 'app.bsky.actor.profile', displayName: 'old', description: 'first' },
                }),
            )
            .mockResolvedValueOnce(json({ error: 'InvalidSwap' }, 400))
            .mockResolvedValueOnce(
                json({
                    cid: 'new-cid',
                    value: { $type: 'app.bsky.actor.profile', displayName: 'old', description: 'concurrent' },
                }),
            )
            .mockResolvedValueOnce(json({ uri: 'at://profile', cid: 'final-cid' }));
        const client = new BskyClient({ did: 'did:plc:viewer', fetchHandler: transport });
        await client.upsertProfile(async (existing) => ({ ...existing, displayName: 'Alice' }));
        expect(transport).toHaveBeenCalledTimes(4);
        const body = JSON.parse(transport.mock.calls[3][1].body);
        expect(body.swapRecord).toBe('new-cid');
        expect(body.record).toMatchObject({ displayName: 'Alice', description: 'concurrent' });
    });
});

describe('Bsky cancellation and preference serialization', () => {
    it('does not dispatch an already cancelled request', async () => {
        const fetch = vi.spyOn(globalThis, 'fetch');
        const controller = new AbortController();
        controller.abort();
        await expect(
            createBskyPublicAgent('https://public.api.bsky.app').getProfile(
                { actor: 'alice.test' },
                { signal: controller.signal },
            ),
        ).rejects.toMatchObject({ name: 'AbortError' });
        expect(fetch).not.toHaveBeenCalled();
    });

    it('cancels one waiter while allowing a shared session refresh to complete', async () => {
        mocks.session.sessionPayload.accessJwt = 'old';
        let finishRefresh!: (session: typeof mocks.session) => void;
        mocks.refresh.mockReset().mockImplementation(
            () =>
                new Promise((resolve) => {
                    finishRefresh = resolve;
                }),
        );
        const fetch = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValueOnce(json({ error: 'ExpiredToken' }, 400))
            .mockResolvedValueOnce(json({ feed: [{ post: { uri: 'at://post' } }] }));
        const controller = new AbortController();
        const client = createBskySessionAgent();
        const cancelled = expect(client.getTimeline({}, { signal: controller.signal })).rejects.toMatchObject({
            name: 'AbortError',
        });
        await vi.waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
        const survivor = client.getTimeline({ limit: 2 });
        controller.abort();
        await cancelled;
        finishRefresh({ ...mocks.session, sessionPayload: { accessJwt: 'renewed', refreshJwt: 'refresh-new' } });
        expect((await survivor).data.feed).toHaveLength(1);
        expect(fetch).toHaveBeenCalledTimes(2);
        expect((fetch.mock.calls[1][0] as Request).headers.get('authorization')).toBe('Bearer renewed');
    });

    it.each([false, true])('persists missing v2 feeds once (legacy: %s)', async (legacy) => {
        const unrelated = { $type: 'app.bsky.actor.defs#adultContentPref', enabled: true };
        let stored: unknown[] = [unrelated];
        if (legacy)
            stored.push({
                $type: 'app.bsky.actor.defs#savedFeedsPref',
                saved: ['at://did:plc:alice/app.bsky.feed.generator/news'],
                pinned: ['at://did:plc:alice/app.bsky.feed.generator/news'],
            });
        let writes = 0;
        const client = new BskyClient({
            fetchHandler: async (url, init) => {
                if (init?.method === 'GET') return json({ preferences: structuredClone(stored) });
                writes += 1;
                stored = JSON.parse(String(init?.body)).preferences;
                return new Response(null);
            },
        });
        const [first, second] = await Promise.all([client.getPreferences(), client.getPreferences()]);
        expect(writes).toBe(1);
        expect(second.savedFeeds).toEqual(first.savedFeeds);
        expect(first.savedFeeds[0]).toMatchObject({ type: 'timeline', value: 'following', pinned: true });
        expect(first.savedFeeds).toHaveLength(legacy ? 2 : 1);
        expect(stored).toContainEqual(unrelated);
    });

    it('propagates migration failures and retries on the next read', async () => {
        const transport = vi
            .fn()
            .mockImplementationOnce(async () => json({ preferences: [] }))
            .mockImplementationOnce(async () => json({ error: 'Unavailable' }, 503))
            .mockImplementationOnce(async () => json({ preferences: [] }))
            .mockImplementationOnce(async () => new Response(null));
        const client = new BskyClient({ fetchHandler: transport });
        await expect(client.getPreferences()).rejects.toMatchObject({ status: 503 });
        expect((await client.getPreferences()).savedFeeds[0].value).toBe('following');
        expect(transport).toHaveBeenCalledTimes(4);
    });

    it('serializes preference writes and skips a cancelled queued update', async () => {
        let stored: unknown[] = [];
        let finishFirst!: () => void;
        let writes = 0;
        const transport = vi.fn(async (url: string, init?: RequestInit) => {
            if (init?.method === 'GET') return json({ preferences: structuredClone(stored) });
            stored = JSON.parse(String(init?.body)).preferences;
            writes += 1;
            if (writes === 1)
                await new Promise<void>((resolve) => {
                    finishFirst = resolve;
                });
            return new Response(null);
        });
        const client = new BskyClient({ did: 'did:plc:viewer', fetchHandler: transport });
        const first = client.updateSavedFeeds((feeds) => [
            ...feeds,
            { id: 'a', type: 'feed', value: 'at://a', pinned: false },
        ]);
        await vi.waitFor(() => expect(writes).toBe(1));
        const controller = new AbortController();
        const update = vi.fn((feeds) => feeds);
        const cancelled = expect(client.updateSavedFeeds(update, { signal: controller.signal })).rejects.toMatchObject({
            name: 'AbortError',
        });
        const second = client.updateSavedFeeds((feeds) => [
            ...feeds,
            { id: 'b', type: 'feed', value: 'at://b', pinned: false },
        ]);
        controller.abort();
        await cancelled;
        expect(transport).toHaveBeenCalledTimes(2);
        finishFirst();
        await first;
        expect(await second).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: 'a' }), expect.objectContaining({ id: 'b' })]),
        );
        expect(writes).toBe(2);
        expect(update).not.toHaveBeenCalled();
        expect(transport).toHaveBeenCalledTimes(4);
    });
});
