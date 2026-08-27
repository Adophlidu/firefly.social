import { describe, expect, test } from 'vitest';

import { formatFarcasterPostFromFirefly } from '#/providers/farcaster/formatFarcasterPostFromFirefly.js';
import {
    normalizeCast,
    normalizeChannelBrief,
    normalizeChannelsPage,
    normalizeCommentsPage,
    normalizeDiscoverChannels,
    normalizeSuggestedFollowList,
    normalizeUsersPage,
} from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import type { Channel, User } from '#/providers/types/Firefly.js';

function user(overrides: Partial<User> & { fid: string | number }): User {
    return {
        pfp: '',
        username: 'alice',
        display_name: 'Alice',
        following: 1,
        followers: 2,
        addresses: [],
        solanaAddresses: [],
        ...overrides,
        fid: String(overrides.fid),
    };
}

describe('normalizeCast', () => {
    test('rebuilds embeds and embed_urls from embedded_urls', () => {
        const cast = normalizeCast({
            fid: 123,
            hash: '0xabc',
            text: 'hello https://example.com/photo.png',
            embeds: [],
            mentions: [],
            mentions_positions: [],
            created_at: '',
            deleted_at: null,
            likeCount: 1,
            recastCount: 2,
            quotedCount: 3,
            replyCount: 4,
            liked: false,
            recasted: false,
            bookmarked: false,
            embedded_urls: ['https://example.com/photo.png', { url: 'https://example.com/clip.mp4' }],
        });

        expect(cast.fid).toBe('123');
        expect(cast.replyCount).toBe('4');
        expect(cast.embeds).toEqual([
            { url: 'https://example.com/photo.png' },
            { url: 'https://example.com/clip.mp4' },
        ]);
        expect(cast.embed_urls).toEqual([
            { url: 'https://example.com/photo.png' },
            { url: 'https://example.com/clip.mp4' },
        ]);
    });

    test('maps embedded_casts onto quotedCast', () => {
        const cast = normalizeCast({
            fid: '1',
            hash: '0x1',
            text: 'quote',
            embeds: [],
            mentions: [],
            mentions_positions: [],
            created_at: '',
            deleted_at: null,
            likeCount: 0,
            recastCount: 0,
            quotedCount: 0,
            replyCount: '0',
            liked: false,
            recasted: false,
            bookmarked: false,
            embedded_casts: [
                {
                    fid: '2',
                    hash: '0x2',
                    text: 'original',
                    embeds: [],
                    mentions: [],
                    mentions_positions: [],
                    created_at: '',
                    deleted_at: null,
                    likeCount: 0,
                    recastCount: 0,
                    quotedCount: 0,
                    replyCount: '0',
                    liked: false,
                    recasted: false,
                    bookmarked: false,
                },
            ],
        });

        expect(cast.quotedCast?.hash).toBe('0x2');
        expect(cast.quotedCast?.text).toBe('original');
    });

    test('lets formatFarcasterPostFromFirefly rebuild media from v3 embedded_urls', () => {
        const post = formatFarcasterPostFromFirefly(
            normalizeCast({
                fid: 123,
                hash: '0xabc',
                text: 'hello https://example.com/photo.png',
                embeds: [],
                mentions: [],
                mentions_positions: [],
                created_at: '',
                deleted_at: null,
                likeCount: 0,
                recastCount: 0,
                quotedCount: 0,
                replyCount: 0,
                liked: false,
                recasted: false,
                bookmarked: false,
                embedded_urls: ['https://example.com/photo.png'],
            }),
        );

        expect(post.metadata.content?.attachments?.[0]?.uri).toBe('https://example.com/photo.png');
    });
});

describe('normalizeUsersPage', () => {
    test('renames items/nextCursor to list/next_cursor', () => {
        expect(
            normalizeUsersPage({
                items: [user({ fid: '99' })],
                nextCursor: 'cursor-1',
            }),
        ).toEqual({
            list: [user({ fid: '99' })],
            next_cursor: 'cursor-1',
        });
    });

    test('treats an empty v3 page as an empty list instead of null', () => {
        expect(normalizeUsersPage({ items: [], nextCursor: null })).toEqual({
            list: [],
            next_cursor: undefined,
        });
    });
});

describe('normalizeCommentsPage', () => {
    test('renames casts to comments', () => {
        const page = normalizeCommentsPage({
            casts: [
                {
                    fid: '1',
                    hash: '0x1',
                    text: 'reply',
                    embeds: [],
                    mentions: [],
                    mentions_positions: [],
                    created_at: '',
                    deleted_at: null,
                    likeCount: 0,
                    recastCount: 0,
                    quotedCount: 0,
                    replyCount: '0',
                    liked: false,
                    recasted: false,
                    bookmarked: false,
                },
            ],
            cursor: 'next',
        });

        expect(page.comments).toHaveLength(1);
        expect(page.comments[0]?.hash).toBe('0x1');
        expect(page.cursor).toBe('next');
    });
});

describe('normalizeDiscoverChannels', () => {
    test('unwraps the v3 { channels } envelope', () => {
        const channel = {
            id: 'firefly',
            image_url: '',
            name: 'Firefly',
            description: '',
            url: 'https://farcaster.xyz/~/channel/firefly',
            parent_url: '',
        } satisfies Channel;

        expect(normalizeDiscoverChannels({ channels: [channel], cursor: 'c1' })).toEqual([
            { ...channel, parent_url: channel.url },
        ]);
    });
});

describe('normalizeChannelsPage', () => {
    test('fills parent_url from url when v3 omits it', () => {
        const page = normalizeChannelsPage({
            channels: [
                {
                    id: 'dev',
                    image_url: '',
                    name: 'Dev',
                    description: '',
                    url: 'https://farcaster.xyz/~/channel/dev',
                    parent_url: undefined as unknown as string,
                },
            ],
            cursor: 'c2',
        });

        expect(page.channels[0]?.parent_url).toBe('https://farcaster.xyz/~/channel/dev');
        expect(page.cursor).toBe('c2');
    });
});

describe('normalizeChannelBrief', () => {
    test('fills parent_url from url when v3 omits it', () => {
        expect(
            normalizeChannelBrief({
                description: '',
                id: 'dev',
                image_url: '',
                name: 'Dev',
                parent_url: undefined as unknown as string,
                url: 'https://farcaster.xyz/~/channel/dev',
            }).parent_url,
        ).toBe('https://farcaster.xyz/~/channel/dev');
    });
});

describe('normalizeSuggestedFollowList', () => {
    test('wraps a bare v3 array and drops pagination', () => {
        const users = [
            {
                pfp: '',
                display_name: 'Bob',
                bio: '',
                username: 'bob',
                following: 0,
                followers: 0,
                addresses: [],
                fid: 7,
                isFollowing: false,
                isFollowedBack: false,
                solanaAddresses: [],
            },
        ];

        expect(normalizeSuggestedFollowList(users)).toEqual({
            suggestedFollowList: users,
            cursor: undefined,
        });
    });
});
