import { RestrictionType } from '@dimensiondev/enums';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    bookmarkLensPostViaSocialApi,
    commentLensPostViaSocialApi,
    followLensProfileViaSocialApi,
    getLensProfileFriendshipViaSocialApi,
    mirrorLensPostViaSocialApi,
    publishLensPostViaSocialApi,
    quoteLensPostViaSocialApi,
    reportLensProfileViaSocialApi,
    muteLensProfileViaSocialApi,
    unmuteLensProfileViaSocialApi,
    unfollowLensProfileViaSocialApi,
    unbookmarkLensPostViaSocialApi,
    unmirrorLensPostViaSocialApi,
    unlikeLensPostViaSocialApi,
    likeLensPostViaSocialApi,
    updateLensProfileViaSocialApi,
} from '#/providers/lens/lensSocialApi.js';

vi.mock('#/providers/lens/SessionHolder.js', () => ({
    lensSessionHolder: {
        sessionRequired: { token: 'lens-access-token' },
    },
}));

vi.mock('#/providers/lens/ensureLensSessionIsValid.js', () => ({
    ensureLensSessionIsValid: (session: unknown) => Promise.resolve(session),
}));

const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn() }));

vi.mock('#/helpers/fetch.js', () => ({ fetch: (...args: unknown[]) => fetchMock(...args) }));

afterEach(() => {
    vi.restoreAllMocks();
});

describe('lensSocialApi', () => {
    it('publishes with the existing Lens token and post options', async () => {
        fetchMock.mockResolvedValue(
            new Response(JSON.stringify({ success: true, data: { postId: 'post-1' } }), { status: 200 }),
        );

        await expect(
            publishLensPostViaSocialApi(
                'lens://metadata',
                [RestrictionType.YouFollower],
                '0x1234567890123456789012345678901234567890',
            ),
        ).resolves.toEqual({ postId: 'post-1' });

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://firefly-graph.r2d2.to/v1/posts/lens');
        expect(init.headers).toEqual({
            'Content-Type': 'application/json',
            'X-Platform-Token': btoa(JSON.stringify({ accessToken: 'lens-access-token' })),
        });
        expect(JSON.parse(String(init.body))).toEqual({
            content: 'lens://metadata',
            feed: '0x1234567890123456789012345678901234567890',
            rules: {
                required: [
                    {
                        followersOnlyRule: {
                            repliesRestricted: true,
                        },
                    },
                ],
            },
        });
    });

    it('uses the quote endpoint and surfaces API errors', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: { postId: 'quote-1' } })))
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ success: false, error: { message: 'Lens rejected post' } }), {
                    status: 400,
                }),
            );
        await expect(quoteLensPostViaSocialApi('post/1', 'intro')).resolves.toEqual({ postId: 'quote-1' });
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://firefly-graph.r2d2.to/v1/posts/lens/post%2F1/quote');

        await expect(quoteLensPostViaSocialApi('post-2', 'intro')).rejects.toThrow('Lens rejected post');
    });

    it('uses the social-api action routes for like and bookmark toggles', async () => {
        fetchMock
            .mockReset()
            .mockImplementation(() =>
                Promise.resolve(
                    new Response(JSON.stringify({ success: true, data: { liked: true } }), { status: 200 }),
                ),
            );

        await likeLensPostViaSocialApi('post/1');
        await unlikeLensPostViaSocialApi('post/1');
        await bookmarkLensPostViaSocialApi('post/1');
        await unbookmarkLensPostViaSocialApi('post/1');

        expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
            ['https://firefly-graph.r2d2.to/v1/posts/lens/post%2F1/like', 'POST'],
            ['https://firefly-graph.r2d2.to/v1/posts/lens/post%2F1/like', 'DELETE'],
            ['https://firefly-graph.r2d2.to/v1/posts/lens/post%2F1/bookmark', 'POST'],
            ['https://firefly-graph.r2d2.to/v1/posts/lens/post%2F1/bookmark', 'DELETE'],
        ]);
    });

    it('uses the mirror route and returns the created repost id', async () => {
        fetchMock.mockReset().mockResolvedValue(
            new Response(JSON.stringify({ success: true, data: { mirrored: true, postId: 'repost-1' } }), {
                status: 200,
            }),
        );

        await expect(mirrorLensPostViaSocialApi('post-1')).resolves.toBe('repost-1');
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://firefly-graph.r2d2.to/v1/posts/lens/post-1/mirror');
    });

    it('uses the social-api route to remove a repost', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValue(
                new Response(JSON.stringify({ success: true, data: { unmirrored: true } }), { status: 200 }),
            );

        await expect(unmirrorLensPostViaSocialApi('post-1')).resolves.toBeUndefined();
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://firefly-graph.r2d2.to/v1/posts/lens/post-1/mirror');
        expect(fetchMock.mock.calls[0]?.[1].method).toBe('DELETE');
    });

    it('uses the comment endpoint', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValue(
                new Response(JSON.stringify({ success: true, data: { postId: 'comment-1' } }), { status: 200 }),
            );

        await expect(commentLensPostViaSocialApi('post-1', 'comment')).resolves.toEqual({ postId: 'comment-1' });
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://firefly-graph.r2d2.to/v1/posts/lens/post-1/comment');
    });

    it('uses social-api routes for profile relationship actions', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }))
            .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }))
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ success: true, data: { muted: true } }), { status: 200 }),
            )
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ success: true, data: { unmuted: true } }), { status: 200 }),
            )
            .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }));

        await followLensProfileViaSocialApi('0xprofile/1');
        await unfollowLensProfileViaSocialApi('0xprofile/1');
        await muteLensProfileViaSocialApi('0xprofile/1');
        await unmuteLensProfileViaSocialApi('0xprofile/1');
        await reportLensProfileViaSocialApi('0xprofile/1');

        expect(fetchMock.mock.calls.map(([url, init]) => [url, init.method])).toEqual([
            ['https://firefly-graph.r2d2.to/v1/profiles/lens/0xprofile%2F1/follow', 'POST'],
            ['https://firefly-graph.r2d2.to/v1/profiles/lens/0xprofile%2F1/follow', 'DELETE'],
            ['https://firefly-graph.r2d2.to/v1/profiles/lens/0xprofile%2F1/mute', 'POST'],
            ['https://firefly-graph.r2d2.to/v1/profiles/lens/0xprofile%2F1/mute', 'DELETE'],
            ['https://firefly-graph.r2d2.to/v1/profiles/lens/0xprofile%2F1/report', 'POST'],
        ]);
    });

    it('rejects mute responses that do not confirm the requested state', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValueOnce(
                new Response(JSON.stringify({ success: true, data: { muted: false } }), { status: 200 }),
            )
            .mockResolvedValueOnce(new Response(JSON.stringify({ success: true, data: {} }), { status: 200 }));

        await expect(muteLensProfileViaSocialApi('0xprofile')).rejects.toThrow('failed to mute');
        await expect(unmuteLensProfileViaSocialApi('0xprofile')).rejects.toThrow('failed to unmute');
    });

    it('reads profile friendship through social-api', async () => {
        fetchMock.mockReset().mockResolvedValue(
            new Response(
                JSON.stringify({
                    success: true,
                    data: { isFollowing: true, isFollowedBack: false },
                }),
                { status: 200 },
            ),
        );

        await expect(getLensProfileFriendshipViaSocialApi('profile/1')).resolves.toEqual({
            isFollowing: true,
            isFollowedBack: false,
        });
        expect(fetchMock.mock.calls[0]?.[0]).toBe(
            'https://firefly-graph.r2d2.to/v1/profiles/lens/profile%2F1/friendship',
        );
        expect(fetchMock.mock.calls[0]?.[1].method).toBeUndefined();
    });

    it('updates Lens profile metadata through social-api', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValue(
                new Response(JSON.stringify({ success: true, data: { updated: true } }), { status: 200 }),
            );

        await expect(updateLensProfileViaSocialApi({ displayName: 'Leif', bio: 'Builder' })).resolves.toBe(true);

        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://firefly-graph.r2d2.to/v1/profiles/lens/me');
        expect(init.method).toBe('PUT');
        expect(JSON.parse(String(init.body))).toEqual({ displayName: 'Leif', bio: 'Builder' });
    });
});
