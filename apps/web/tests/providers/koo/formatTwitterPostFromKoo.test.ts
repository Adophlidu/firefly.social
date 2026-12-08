import { AttachmentType, PostType, Source } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { formatTwitterPostFromKoo } from '#/providers/koo/formatTwitterPostFromKoo.js';
import type { KooTweet } from '#/providers/types/Koo.js';

function kooTweet(overrides: Partial<KooTweet> = {}): KooTweet {
    return {
        rest_id: '1985566023000000000',
        legacy: {
            full_text: 'hello world',
            created_at: 'Wed Oct 05 20:12:00 +0000 2022',
            favorite_count: 10,
            reply_count: 2,
            retweet_count: 3,
            quote_count: 1,
        },
        views: { count: '1234' },
        core: {
            user_results: {
                result: {
                    rest_id: '44196397',
                    is_blue_verified: true,
                    legacy: {
                        screen_name: 'elonmusk',
                        name: 'Elon Musk',
                        followers_count: 200000000,
                        friends_count: 500,
                    },
                },
            },
        },
        ...overrides,
    };
}

describe('formatTwitterPostFromKoo', () => {
    it('maps a KooTweet to a Post', () => {
        const post = formatTwitterPostFromKoo(kooTweet());

        expect(post.postId).toBe('1985566023000000000');
        expect(post.publicationId).toBe('1985566023000000000');
        expect(post.source).toBe(Source.Twitter);
        expect(post.type).toBe(PostType.Post);
        expect(post.author.profileId).toBe('44196397');
        expect(post.author.handle).toBe('elonmusk');
        expect(post.metadata.content?.content).toBe('hello world');
        expect(post.stats).toEqual({
            reactions: 10,
            comments: 2,
            mirrors: 3,
            quotes: 1,
            views: 1234,
        });
        expect(post.timestamp).toBe(new Date('Wed Oct 05 20:12:00 +0000 2022').valueOf());
    });

    it('maps photo media to an attachment', () => {
        const tweet = kooTweet({
            legacy: {
                ...kooTweet().legacy,
                extended_entities: {
                    media: [{ type: 'photo', media_url_https: 'https://pbs.twimg.com/media/example.jpg' }],
                },
            },
        });

        const post = formatTwitterPostFromKoo(tweet);

        expect(post.metadata.content?.attachments).toEqual([
            { type: AttachmentType.Image, uri: 'https://pbs.twimg.com/media/example.jpg' },
        ]);
    });

    it('prefers the m3u8 playlist for video media when present', () => {
        const tweet = kooTweet({
            legacy: {
                ...kooTweet().legacy,
                extended_entities: {
                    media: [
                        {
                            type: 'video',
                            media_url_https: 'https://pbs.twimg.com/amplify_video_thumb/example.jpg',
                            video_info: {
                                variants: [
                                    { content_type: 'application/x-mpegURL', url: 'https://video.twimg.com/a.m3u8' },
                                    {
                                        content_type: 'video/mp4',
                                        url: 'https://video.twimg.com/low.mp4',
                                        bitrate: 632000,
                                    },
                                    {
                                        content_type: 'video/mp4',
                                        url: 'https://video.twimg.com/high.mp4',
                                        bitrate: 2176000,
                                    },
                                ],
                            },
                        },
                    ],
                },
            },
        });

        expect(formatTwitterPostFromKoo(tweet).metadata.content?.asset).toEqual({
            type: AttachmentType.Video,
            uri: 'https://video.twimg.com/a.m3u8',
            coverUri: 'https://pbs.twimg.com/amplify_video_thumb/example.jpg',
        });
    });

    it('falls back to the highest-bitrate mp4 when no m3u8 variant exists', () => {
        const tweet = kooTweet({
            legacy: {
                ...kooTweet().legacy,
                extended_entities: {
                    media: [
                        {
                            type: 'video',
                            media_url_https: 'https://pbs.twimg.com/amplify_video_thumb/example.jpg',
                            video_info: {
                                variants: [
                                    {
                                        content_type: 'video/mp4',
                                        url: 'https://video.twimg.com/low.mp4',
                                        bitrate: 632000,
                                    },
                                    {
                                        content_type: 'video/mp4',
                                        url: 'https://video.twimg.com/high.mp4',
                                        bitrate: 2176000,
                                    },
                                ],
                            },
                        },
                    ],
                },
            },
        });

        expect(formatTwitterPostFromKoo(tweet).metadata.content?.asset).toEqual({
            type: AttachmentType.Video,
            uri: 'https://video.twimg.com/high.mp4',
            coverUri: 'https://pbs.twimg.com/amplify_video_thumb/example.jpg',
        });
    });

    it('ignores variants with empty or missing urls when picking video media', () => {
        const tweet = kooTweet({
            legacy: {
                ...kooTweet().legacy,
                extended_entities: {
                    media: [
                        {
                            type: 'video',
                            media_url_https: 'https://pbs.twimg.com/amplify_video_thumb/example.jpg',
                            video_info: {
                                variants: [
                                    { content_type: 'application/x-mpegURL', url: '' },
                                    {
                                        content_type: undefined as unknown as string,
                                        url: undefined as unknown as string,
                                    },
                                    {
                                        content_type: 'video/mp4',
                                        url: 'https://video.twimg.com/high.mp4',
                                        bitrate: 2176000,
                                    },
                                ],
                            },
                        },
                    ],
                },
            },
        });

        expect(formatTwitterPostFromKoo(tweet).metadata.content?.asset).toEqual({
            type: AttachmentType.Video,
            uri: 'https://video.twimg.com/high.mp4',
            coverUri: 'https://pbs.twimg.com/amplify_video_thumb/example.jpg',
        });
    });

    it('maps a quoted tweet onto quoteOn', () => {
        const post = formatTwitterPostFromKoo(
            kooTweet({
                quoted_status_result: {
                    result: kooTweet({ rest_id: '111', legacy: { ...kooTweet().legacy, full_text: 'quoted' } }),
                },
            }),
        );

        expect(post.type).toBe(PostType.Quote);
        expect(post.quoteOn?.postId).toBe('111');
        expect(post.quoteOn?.metadata.content?.content).toBe('quoted');
    });

    it('falls back to a dummy author when core.user_results is absent', () => {
        const tweet = kooTweet();
        delete tweet.core;

        const post = formatTwitterPostFromKoo(tweet);

        expect(post.author.source).toBe(Source.Twitter);
        expect(post.author.profileId).toBe('');
    });

    it('expands t.co urls, strips media links, and maps mentions', () => {
        const post = formatTwitterPostFromKoo(
            kooTweet({
                legacy: {
                    ...kooTweet().legacy,
                    full_text: 'see https://t.co/abc @elonmusk https://t.co/pic',
                    entities: {
                        urls: [{ url: 'https://t.co/abc', expanded_url: 'https://tesla.com' }],
                        user_mentions: [{ id_str: '44196397', screen_name: 'elonmusk', name: 'Elon Musk' }],
                        media: [
                            {
                                type: 'photo',
                                media_url_https: 'https://pbs.twimg.com/media/example.jpg',
                                url: 'https://t.co/pic',
                            },
                        ],
                    },
                },
            }),
        );

        expect(post.metadata.content?.content).toBe('see https://tesla.com @elonmusk');
        expect(post.mentions).toEqual([
            expect.objectContaining({
                profileId: '44196397',
                handle: 'elonmusk',
                displayName: 'Elon Musk',
                source: Source.Twitter,
            }),
        ]);
    });

    it('maps a retweet as a mirror of the original tweet', () => {
        const post = formatTwitterPostFromKoo(
            kooTweet({
                rest_id: '222',
                retweeted_status_result: {
                    result: kooTweet({ rest_id: '111', legacy: { ...kooTweet().legacy, full_text: 'original' } }),
                },
            }),
        );

        expect(post.type).toBe(PostType.Mirror);
        expect(post.hasMirrored).toBe(true);
        expect(post.postId).toBe('111');
        expect(post.metadata.content?.content).toBe('original');
    });
});
