import { AttachmentType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { formatTwitterPostFromNitter } from '#/providers/nitter/formatTwitterPostFromNitter.js';
import { type Tweet, UserVerifiedType } from '#/providers/types/Nitter.js';

function nitterTweet(overrides: Partial<Tweet> = {}): Tweet {
    return {
        id: '123456',
        threadId: '0',
        replyId: '0',
        user: {
            id: '42',
            username: 'alice',
            fullname: 'Alice',
            location: '',
            website: '',
            bio: '',
            userPic: 'profile_images/1/a.jpg',
            banner: '',
            pinnedTweet: 0,
            following: 0,
            followers: 0,
            tweets: 0,
            likes: 0,
            media: 0,
            verifiedType: UserVerifiedType.None,
            protected: false,
            suspended: false,
            joinDate: 1700000000,
        },
        text: 'hello video',
        time: 1700000000,
        reply: [],
        pinned: false,
        hasThread: false,
        available: true,
        tombstone: '',
        location: '',
        source: '',
        stats: { replies: 0, retweets: 0, likes: 0, quotes: 0, views: 0 },
        retweet: null,
        quote: null,
        card: null,
        poll: null,
        media: null,
        history: null,
        note: null,
        isAd: false,
        isAI: false,
        ...overrides,
    };
}

describe('formatTwitterPostFromNitter', () => {
    it('prefers the m3u8 playlist for video media while extracting dimensions from the mp4 variant', () => {
        const post = formatTwitterPostFromNitter(
            nitterTweet({
                media: [
                    {
                        type: 'video',
                        durationMs: 12_000,
                        url: '',
                        thumb: 'pbs.twimg.com/ext_tw_video_thumb/1/pu/img/thumb.jpg',
                        available: true,
                        reason: '',
                        title: '',
                        description: '',
                        variants: [
                            {
                                contentType: 'application/x-mpegURL',
                                url: 'https://video.twimg.com/ext_tw_video/1/pu/pl/master.m3u8?tag=12',
                                bitrate: 0,
                                resolution: 0,
                            },
                            {
                                contentType: 'video/mp4',
                                url: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/480x270/low.mp4?tag=12',
                                bitrate: 256_000,
                                resolution: 480,
                            },
                            {
                                contentType: 'video/mp4',
                                url: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/1280x720/high.mp4?tag=12',
                                bitrate: 2_176_000,
                                resolution: 1280,
                            },
                        ],
                    },
                ],
            }),
        );

        expect(post.metadata.content?.asset).toEqual({
            type: AttachmentType.Video,
            uri: 'https://video.twimg.com/ext_tw_video/1/pu/pl/master.m3u8?tag=12',
            coverUri: 'https://nitter.r2d2.to/pic/ext_tw_video_thumb%2F1%2Fpu%2Fimg%2Fthumb.jpg',
            width: 1280,
            height: 720,
        });
    });

    it('falls back to the last mp4 variant when no m3u8 variant exists', () => {
        const post = formatTwitterPostFromNitter(
            nitterTweet({
                media: [
                    {
                        type: 'video',
                        durationMs: 12_000,
                        url: '',
                        thumb: 'pbs.twimg.com/ext_tw_video_thumb/1/pu/img/thumb.jpg',
                        available: true,
                        reason: '',
                        title: '',
                        description: '',
                        variants: [
                            {
                                contentType: 'video/mp4',
                                url: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/480x270/low.mp4?tag=12',
                                bitrate: 256_000,
                                resolution: 480,
                            },
                            {
                                contentType: 'video/mp4',
                                url: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/1280x720/high.mp4?tag=12',
                                bitrate: 2_176_000,
                                resolution: 1280,
                            },
                        ],
                    },
                ],
            }),
        );

        expect(post.metadata.content?.asset).toEqual({
            type: AttachmentType.Video,
            uri: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/1280x720/high.mp4?tag=12',
            coverUri: 'https://nitter.r2d2.to/pic/ext_tw_video_thumb%2F1%2Fpu%2Fimg%2Fthumb.jpg',
            width: 1280,
            height: 720,
        });
    });

    it('skips variants with empty or missing urls instead of dropping the video', () => {
        const post = formatTwitterPostFromNitter(
            nitterTweet({
                media: [
                    {
                        type: 'video',
                        durationMs: 12_000,
                        url: '',
                        thumb: 'pbs.twimg.com/ext_tw_video_thumb/1/pu/img/thumb.jpg',
                        available: true,
                        reason: '',
                        title: '',
                        description: '',
                        variants: [
                            {
                                contentType: 'application/x-mpegURL',
                                url: '',
                                bitrate: 0,
                                resolution: 0,
                            },
                            {
                                contentType: undefined as unknown as string,
                                url: undefined as unknown as string,
                                bitrate: 0,
                                resolution: 0,
                            },
                            {
                                contentType: 'video/mp4',
                                url: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/1280x720/high.mp4?tag=12',
                                bitrate: 2_176_000,
                                resolution: 1280,
                            },
                        ],
                    },
                ],
            }),
        );

        expect(post.metadata.content?.asset).toEqual({
            type: AttachmentType.Video,
            uri: 'https://video.twimg.com/ext_tw_video/1/pu/vid/avc1/1280x720/high.mp4?tag=12',
            coverUri: 'https://nitter.r2d2.to/pic/ext_tw_video_thumb%2F1%2Fpu%2Fimg%2Fthumb.jpg',
            width: 1280,
            height: 720,
        });
    });
});
