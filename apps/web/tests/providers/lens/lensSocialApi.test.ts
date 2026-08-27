import { RestrictionType } from '@dimensiondev/enums';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    bookmarkLensPostViaSocialApi,
    commentLensPostViaSocialApi,
    mirrorLensPostViaSocialApi,
    publishLensPostViaSocialApi,
    quoteLensPostViaSocialApi,
    unbookmarkLensPostViaSocialApi,
    unvoteLensPostViaSocialApi,
    upvoteLensPostViaSocialApi,
} from '#/providers/lens/lensSocialApi.js';

vi.mock('#/providers/lens/SessionHolder.js', () => ({
    lensSessionHolder: {
        sessionRequired: { token: 'lens-access-token' },
    },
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

        await upvoteLensPostViaSocialApi('post/1');
        await unvoteLensPostViaSocialApi('post/1');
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

    it('uses the comment endpoint', async () => {
        fetchMock
            .mockReset()
            .mockResolvedValue(
                new Response(JSON.stringify({ success: true, data: { postId: 'comment-1' } }), { status: 200 }),
            );

        await expect(commentLensPostViaSocialApi('post-1', 'comment')).resolves.toEqual({ postId: 'comment-1' });
        expect(fetchMock.mock.calls[0]?.[0]).toBe('https://firefly-graph.r2d2.to/v1/posts/lens/post-1/comment');
    });
});
