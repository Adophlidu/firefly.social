import { moderatePost, RichText } from '@atproto/api';
import type { AppBskyActorDefs, AppBskyFeedDefs, ModerationPrefs } from '@atproto/api';
import { describe, expect, it, vi } from 'vitest';

import { BskyClient } from '#/providers/bsky/BskyClient.js';
import { hasBskyModerationCause } from '#/providers/bsky/bskyModeration.js';
import { BSKY_LABELER_DID, parseBskyPreferences } from '#/providers/bsky/bskyPreferences.js';
import { BskyRichText } from '#/providers/bsky/BskyRichText.js';

const did = 'did:plc:author';
const base: AppBskyFeedDefs.PostView = {
    uri: `at://${did}/app.bsky.feed.post/a`,
    cid: 'cid',
    indexedAt: '2026-01-01T00:00:00Z',
    author: { did, handle: 'alice.test' },
    record: { $type: 'app.bsky.feed.post', text: 'Hello world', createdAt: '2026-01-01T00:00:00Z' },
};
const preferences = () => parseBskyPreferences([]).moderationPrefs;
const label = (val: string, src = BSKY_LABELER_DID) => ({ val, src, uri: base.uri, cts: base.indexedAt });

// The former SDK is a development-only oracle. These fixtures keep observable behavior intact.
describe('moderation parity', () => {
    it('matches labels, viewer flags, self posts, and hidden posts, including visible replies', () => {
        let hidden = 0;
        let visible = 0;
        for (const val of [
            'porn',
            'sexual',
            'nudity',
            'graphic-media',
            'gore',
            '!hide',
            '!warn',
            '!no-unauthenticated',
            'custom',
        ]) {
            for (const source of [BSKY_LABELER_DID, did, 'did:plc:unsubscribed']) {
                for (const userDid of [undefined, 'did:plc:viewer', did]) {
                    for (const enabled of [true, false]) {
                        for (const setting of ['hide', 'warn', 'ignore'] as const) {
                            const prefs = preferences();
                            prefs.adultContentEnabled = enabled;
                            prefs.labels[val] = setting;
                            const post = { ...base, labels: [label(val, source)] };
                            const expected = moderatePost(post, { prefs, userDid }).causes.length > 0;
                            const actual = hasBskyModerationCause(post, prefs, userDid);
                            expect(actual, JSON.stringify({ val, source, userDid, enabled, setting })).toBe(expected);
                            actual ? hidden++ : visible++;
                        }
                    }
                }
            }
        }
        for (const viewer of [{ muted: true }, { blocking: 'at://block' }, { blockedBy: true }, {}]) {
            const post = { ...base, author: { ...base.author, viewer } };
            for (const userDid of [did, 'did:plc:viewer']) {
                expect(hasBskyModerationCause(post, preferences(), userDid)).toBe(
                    moderatePost(post, { prefs: preferences(), userDid }).causes.length > 0,
                );
            }
        }
        expect(hasBskyModerationCause(base, { ...preferences(), hiddenPosts: [base.uri] })).toBe(true);
        expect(hidden).toBeGreaterThan(0);
        expect(visible).toBeGreaterThan(0);
    });
    it('matches muted words, hashtags, language rules, expiry, and following exclusions', () => {
        let hidden = 0;
        let visible = 0;
        for (const text of [
            'hello',
            'SAY HELLO!',
            'hello-world',
            'helloworld',
            'h.e.l.l.o',
            'and/or hello',
            '你好世界',
            'a cat',
            'no match',
        ]) {
            for (const value of ['hello', 'cat', '你好', 'h', 'no match']) {
                for (const lang of ['en', 'zh']) {
                    const prefs = preferences();
                    prefs.mutedWords = [{ value, targets: ['content'], actorTarget: 'all' }];
                    const post = { ...base, record: { ...(base.record as object), text, langs: [lang] } };
                    const actual = hasBskyModerationCause(post, prefs, 'did:plc:viewer');
                    expect(actual, JSON.stringify({ text, value, lang })).toBe(
                        moderatePost(post, { prefs, userDid: 'did:plc:viewer' }).causes.length > 0,
                    );
                    actual ? hidden++ : visible++;
                }
            }
        }
        for (const word of [
            { value: 'hello', targets: ['tag'], actorTarget: 'all' },
            { value: 'hello', targets: ['content'], actorTarget: 'all', expiresAt: '2000-01-01T00:00:00Z' },
            { value: 'hello', targets: ['content'], actorTarget: 'exclude-following' },
        ]) {
            const prefs = { ...preferences(), mutedWords: [word] };
            const post = {
                ...base,
                author: { ...base.author, viewer: { following: 'at://follow' } },
                record: { ...(base.record as object), tags: ['hello'] },
            };
            expect(hasBskyModerationCause(post, prefs, 'did:plc:viewer')).toBe(
                moderatePost(post, { prefs, userDid: 'did:plc:viewer' }).causes.length > 0,
            );
        }
        expect(hidden).toBeGreaterThan(0);
        expect(visible).toBeGreaterThan(0);
    });
    it('includes quote, image alt text, and link-card moderation', () => {
        const quote = {
            $type: 'app.bsky.embed.record#viewRecord',
            uri: 'at://quoted',
            cid: 'quote-cid',
            indexedAt: base.indexedAt,
            author: { did: 'did:plc:quoted', handle: 'quote.test' },
            value: { $type: 'app.bsky.feed.post', text: 'hello muted', createdAt: base.indexedAt },
        };
        const image = {
            $type: 'app.bsky.embed.images#view',
            images: [{ alt: 'hello muted', thumb: 'https://image', fullsize: 'https://image' }],
        };
        const external = {
            $type: 'app.bsky.embed.external#view',
            external: { uri: 'https://example.com', title: 'hello muted', description: 'card' },
        };
        const prefs: ModerationPrefs = {
            ...preferences(),
            mutedWords: [{ value: 'muted', targets: ['content'], actorTarget: 'all' }],
        };
        for (const embed of [
            { $type: 'app.bsky.embed.record#view', record: quote },
            { $type: 'app.bsky.embed.record#view', record: { ...quote, labels: [label('porn')] } },
            {
                $type: 'app.bsky.embed.recordWithMedia#view',
                record: { $type: 'app.bsky.embed.record#view', record: quote },
                media: image,
            },
            {
                $type: 'app.bsky.embed.recordWithMedia#view',
                record: { $type: 'app.bsky.embed.record#view', record: quote },
                media: external,
            },
            external,
        ]) {
            const post = { ...base, embed };
            const expected = moderatePost(post, { prefs, userDid: 'did:plc:viewer' }).causes.length > 0;
            expect(expected).toBe(true);
            expect(hasBskyModerationCause(post, prefs, 'did:plc:viewer')).toBe(expected);
        }
    });
});

describe('rich text parity', () => {
    it.each([
        '你好 😀 @alice.test https://example.com/path?q=1 #标签 $btc',
        'Visit (https://example.com/a(b)) and example.com/end.',
        '@alice.test hi #hello-world #123 ＃中文',
        '👩‍💻 hello https://example.com/你好 @bob.test',
        'Plain text without facets',
    ])('preserves UTF-8 facets and segments: %s', async (text) => {
        const resolveHandle = vi.fn().mockResolvedValue({ data: { did: 'did:plc:resolved' } });
        const client = new BskyClient({ fetchHandler: vi.fn() });
        client.com.atproto.identity.resolveHandle = resolveHandle;
        const old = new RichText({ text });
        await old.detectFacets({ com: { atproto: { identity: { resolveHandle } } } } as unknown as Parameters<
            RichText['detectFacets']
        >[0]);
        const current = new BskyRichText({ text });
        await current.detectFacets(client);
        const normalized = (facets: typeof current.facets) =>
            facets?.map(({ index, features }) => ({ index, features }));
        expect(normalized(current.facets)).toEqual(normalized(old.facets));
        expect([...current.segments()].map((x) => [x.text, x.link?.uri, x.mention?.did])).toEqual(
            [...old.segments()].map((x) => [x.text, x.link?.uri, x.mention?.did]),
        );
        expect([...current.segments()].map((x) => x.text).join('')).toBe(text);
    });
});

describe('preferences', () => {
    it('keeps legacy feeds, label settings, and interests', () => {
        const prefs: AppBskyActorDefs.Preferences = [
            {
                $type: 'app.bsky.actor.defs#savedFeedsPref',
                saved: ['at://did:plc:alice/app.bsky.feed.generator/a'],
                pinned: [],
            },
            { $type: 'app.bsky.actor.defs#contentLabelPref', label: 'nsfw', visibility: 'show' },
            { $type: 'app.bsky.actor.defs#interestsPref', tags: ['art'] },
        ];
        const result = parseBskyPreferences(prefs);
        expect(result.savedFeeds).toHaveLength(2);
        expect(result.savedFeeds[1].value).toBe('at://did:plc:alice/app.bsky.feed.generator/a');
        expect(result.moderationPrefs.labels.porn).toBe('ignore');
        expect(result.interests.tags).toEqual(['art']);
    });
});
