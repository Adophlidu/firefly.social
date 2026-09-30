import { describe, expect, it } from 'vitest';

import {
    channelHref,
    parseChannelCardPayload,
    parseSocialPostPayload,
    parseSocialProfilePayload,
    socialPostHref,
    socialProfileHref,
} from '#/socialEntityCardData.js';

const SITE = 'https://firefly.social';
const AUTHOR = { displayName: 'Vitalik', handle: '@vitalik.eth', avatar: 'https://example.com/a.png' };

describe('parseSocialPostPayload', () => {
    it('parses a full payload', () => {
        expect(
            parseSocialPostPayload({
                source: 'farcaster',
                id: '0xabc',
                author: AUTHOR,
                text: '  hello  ',
                media: [
                    { url: 'https://example.com/1.png', kind: 'image' },
                    { url: 'http://example.com/2.png', kind: 'image' },
                    { url: 'https://example.com/3.mp4', kind: 'audio' },
                ],
                createdAt: 1_700_000_000_000,
                stats: { replies: 3, likes: 10, reposts: -1 },
            }),
        ).toEqual({
            source: 'farcaster',
            id: '0xabc',
            author: { displayName: 'Vitalik', handle: 'vitalik.eth', avatar: 'https://example.com/a.png' },
            text: 'hello',
            media: [{ url: 'https://example.com/1.png', kind: 'image' }],
            createdAt: 1_700_000_000_000,
            stats: { replies: 3, likes: 10, reposts: undefined },
        });
    });

    it('accepts Bluesky ids and truncates long text', () => {
        const parsed = parseSocialPostPayload({
            source: 'bsky',
            id: 'did:plc:abc_3kxyz',
            author: AUTHOR,
            text: 'a'.repeat(5000),
        });
        expect(parsed?.id).toBe('did:plc:abc_3kxyz');
        expect(parsed?.text).toHaveLength(4001);
        expect(parsed?.text?.endsWith('…')).toBe(true);
    });

    it('rejects a missing author, unknown source or unsafe id', () => {
        expect(parseSocialPostPayload({ source: 'farcaster', id: '0xabc' })).toBeNull();
        expect(parseSocialPostPayload({ source: 'x', id: '1', author: AUTHOR })).toBeNull();
        expect(parseSocialPostPayload({ source: 'lens', id: '../admin', author: AUTHOR })).toBeNull();
    });

    it('drops a non-https avatar', () => {
        const parsed = parseSocialPostPayload({
            source: 'lens',
            id: 'slug',
            author: { ...AUTHOR, avatar: 'javascript:alert(1)' },
        });
        expect(parsed?.author.avatar).toBeUndefined();
    });
});

describe('parseSocialProfilePayload', () => {
    it('parses a profile and allows a leading underscore in handles', () => {
        expect(
            parseSocialProfilePayload({
                source: 'twitter',
                handle: '_foo',
                displayName: 'Foo',
                followerCount: 12,
                verified: true,
            }),
        ).toMatchObject({ source: 'twitter', handle: '_foo', displayName: 'Foo', followerCount: 12, verified: true });
    });

    it('rejects a handle with a slash', () => {
        expect(parseSocialProfilePayload({ source: 'lens', handle: 'a/b', displayName: 'A' })).toBeNull();
    });
});

describe('parseChannelCardPayload', () => {
    it('parses a channel', () => {
        expect(parseChannelCardPayload({ source: 'farcaster', id: 'base', name: 'Base', followerCount: 5 })).toEqual({
            source: 'farcaster',
            id: 'base',
            name: 'Base',
            image: undefined,
            description: undefined,
            followerCount: 5,
        });
    });

    it('rejects a missing name', () => {
        expect(parseChannelCardPayload({ source: 'farcaster', id: 'base' })).toBeNull();
    });
});

describe('hrefs', () => {
    it('maps twitter to x and encodes ids', () => {
        expect(socialPostHref(SITE, { source: 'twitter', id: '123' })).toBe('https://firefly.social/post/x/123');
        expect(socialPostHref(SITE, { source: 'bsky', id: 'did:plc:a_b' })).toBe(
            'https://firefly.social/post/bsky/did%3Aplc%3Aa_b',
        );
        expect(socialProfileHref(SITE, { source: 'lens', handle: 'stani' })).toBe(
            'https://firefly.social/profile/lens/stani',
        );
        expect(channelHref(SITE, { source: 'farcaster', id: 'base' })).toBe(
            'https://firefly.social/club/farcaster/base',
        );
    });
});
