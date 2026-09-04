import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    blockBskyProfileViaSocialApi,
    deleteBskyPostViaSocialApi,
    followBskyProfileViaSocialApi,
    likeBskyPostViaSocialApi,
    mirrorBskyPostViaSocialApi,
    muteBskyProfileViaSocialApi,
    unfollowBskyProfileViaSocialApi,
    unlikeBskyPostViaSocialApi,
    unmirrorBskyPostViaSocialApi,
    unmuteBskyProfileViaSocialApi,
    unblockBskyProfileViaSocialApi,
} from '#/providers/bsky/bskySocialApi.js';

const mocks = vi.hoisted(() => ({
    ensureSession: vi.fn(),
    fetch: vi.fn(),
    resumeSession: vi.fn(),
    session: undefined as
        | undefined
        | {
              did: string;
              sessionPayload: { accessJwt: string; refreshJwt: string };
          },
    updateSession: vi.fn(),
}));

vi.mock('#/helpers/fetch.js', () => ({ fetch: (...args: unknown[]) => mocks.fetch(...args) }));
vi.mock('#/helpers/updateCurrentSessionToStorage.js', () => ({
    updateCurrentSessionToStorage: (...args: unknown[]) => mocks.updateSession(...args),
}));
vi.mock('#/providers/bsky/ensureBskySessionIsValid.js', () => ({
    ensureBskySessionIsValid: (...args: unknown[]) => mocks.ensureSession(...args),
}));
vi.mock('#/providers/bsky/SessionHolder.js', () => ({
    bskySessionHolder: {
        get sessionRequired() {
            if (!mocks.session) throw new Error('No session found.');
            return mocks.session;
        },
        resumeSession: (...args: unknown[]) => mocks.resumeSession(...args),
    },
}));

function success(data: Record<string, unknown>) {
    return new Response(JSON.stringify({ success: true, data }), { status: 200 });
}

describe('bskySocialApi', () => {
    beforeEach(() => {
        mocks.session = {
            did: 'did:plc:viewer',
            sessionPayload: { accessJwt: 'access-jwt', refreshJwt: 'refresh-jwt' },
        };
        mocks.fetch.mockReset();
        mocks.ensureSession.mockReset().mockImplementation((session) => Promise.resolve(session));
        mocks.resumeSession.mockReset().mockResolvedValue(undefined);
        mocks.updateSession.mockReset();
    });

    afterEach(() => vi.restoreAllMocks());

    it('uses the eleven social-api method and path combinations with complete credentials', async () => {
        mocks.fetch
            .mockResolvedValueOnce(success({ liked: true }))
            .mockResolvedValueOnce(success({ unliked: true }))
            .mockResolvedValueOnce(success({ mirrored: true, postId: 'at://did:plc:viewer/app.bsky.feed.repost/1' }))
            .mockResolvedValueOnce(success({ unmirrored: true }))
            .mockResolvedValueOnce(success({ followed: true }))
            .mockResolvedValueOnce(success({ unfollowed: true }))
            .mockResolvedValueOnce(success({ blocked: true }))
            .mockResolvedValueOnce(success({ unblocked: true }))
            .mockResolvedValueOnce(success({ muted: true }))
            .mockResolvedValueOnce(success({ unmuted: true }))
            .mockResolvedValueOnce(success({ deleted: true }));

        await likeBskyPostViaSocialApi('author_record');
        await unlikeBskyPostViaSocialApi('author_record');
        await expect(mirrorBskyPostViaSocialApi('author_record')).resolves.toBe(
            'at://did:plc:viewer/app.bsky.feed.repost/1',
        );
        await unmirrorBskyPostViaSocialApi('author_record');
        await followBskyProfileViaSocialApi('did:plc:user/with?chars');
        await unfollowBskyProfileViaSocialApi('did:plc:user/with?chars');
        await blockBskyProfileViaSocialApi('did:plc:user/with?chars');
        await unblockBskyProfileViaSocialApi('did:plc:user/with?chars');
        await muteBskyProfileViaSocialApi('did:plc:user/with?chars');
        await unmuteBskyProfileViaSocialApi('did:plc:user/with?chars');
        await deleteBskyPostViaSocialApi('author_record');

        const postUri = encodeURIComponent('at://did:plc:author/app.bsky.feed.post/record');
        const profileId = encodeURIComponent('did:plc:user/with?chars');
        expect(mocks.fetch.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
            [`https://firefly-graph.r2d2.to/v1/posts/bsky/${postUri}/like`, 'POST'],
            [`https://firefly-graph.r2d2.to/v1/posts/bsky/${postUri}/like`, 'DELETE'],
            [`https://firefly-graph.r2d2.to/v1/posts/bsky/${postUri}/mirror`, 'POST'],
            [`https://firefly-graph.r2d2.to/v1/posts/bsky/${postUri}/mirror`, 'DELETE'],
            [`https://firefly-graph.r2d2.to/v1/profiles/bsky/${profileId}/follow`, 'POST'],
            [`https://firefly-graph.r2d2.to/v1/profiles/bsky/${profileId}/follow`, 'DELETE'],
            [`https://firefly-graph.r2d2.to/v1/profiles/bsky/${profileId}/block`, 'POST'],
            [`https://firefly-graph.r2d2.to/v1/profiles/bsky/${profileId}/block`, 'DELETE'],
            [`https://firefly-graph.r2d2.to/v1/profiles/bsky/${profileId}/mute`, 'POST'],
            [`https://firefly-graph.r2d2.to/v1/profiles/bsky/${profileId}/mute`, 'DELETE'],
            [`https://firefly-graph.r2d2.to/v1/posts/bsky/${postUri}`, 'DELETE'],
        ]);
        const [, init] = mocks.fetch.mock.calls[0] as [string, RequestInit];
        expect(init.headers).toEqual({
            'X-Platform-Token': btoa(JSON.stringify({ accessJwt: 'access-jwt', did: 'did:plc:viewer' })),
        });
    });

    it('requires a Bsky session before making a request', async () => {
        mocks.session = undefined;
        await expect(likeBskyPostViaSocialApi('author_record')).rejects.toThrow('No session found.');
        expect(mocks.fetch).not.toHaveBeenCalled();
    });

    it('surfaces HTTP and API errors', async () => {
        mocks.fetch
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ success: false, error: { message: 'Bsky rejected request' } }), {
                    status: 401,
                }),
            )
            .mockResolvedValueOnce(new Response(JSON.stringify({ success: false }), { status: 200 }));

        await expect(likeBskyPostViaSocialApi('author_record')).rejects.toThrow('Bsky rejected request');
        await expect(likeBskyPostViaSocialApi('author_record')).rejects.toThrow('Bsky Social API request failed (200)');
    });

    it('rejects false operation results', async () => {
        mocks.fetch.mockResolvedValue(success({ followed: false }));
        await expect(followBskyProfileViaSocialApi('did:plc:user')).rejects.toThrow(
            'Bsky Social API failed to follow profile',
        );

        mocks.fetch.mockResolvedValue(success({ deleted: false }));
        await expect(deleteBskyPostViaSocialApi('author_record')).rejects.toThrow(
            'Bsky Social API failed to delete post',
        );
    });

    it('persists a refreshed session before sending its access token', async () => {
        const refreshed = {
            did: 'did:plc:viewer',
            sessionPayload: { accessJwt: 'fresh-access', refreshJwt: 'fresh-refresh' },
        };
        mocks.ensureSession.mockResolvedValue(refreshed);
        mocks.fetch.mockResolvedValue(success({ liked: true }));

        await likeBskyPostViaSocialApi('author_record');

        expect(mocks.updateSession).toHaveBeenCalledWith('Bsky', refreshed);
        expect(mocks.resumeSession).toHaveBeenCalledWith(refreshed);
        const [, init] = mocks.fetch.mock.calls[0] as [string, RequestInit];
        expect(init.headers).toEqual({
            'X-Platform-Token': btoa(JSON.stringify({ accessJwt: 'fresh-access', did: 'did:plc:viewer' })),
        });
    });
});
