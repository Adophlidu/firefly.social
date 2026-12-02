import { describe, expect, it } from 'vitest';

import {
    countPostDraft,
    measurePostDraftLength,
    parsePostDraftCardPayload,
    POST_DRAFT_CHAR_LIMITS,
    POST_DRAFT_MAX_TEXT,
} from '#/postDraftCardData.js';

describe('parsePostDraftCardPayload', () => {
    it('keeps the text, platform and title', () => {
        expect(
            parsePostDraftCardPayload({
                text: 'gm\n\nshipping today',
                platform: 'twitter',
                title: 'Version 2 · shorter',
                schemaVersion: 1,
            }),
        ).toEqual({ text: 'gm\n\nshipping today', platform: 'twitter', title: 'Version 2 · shorter' });
    });

    it('accepts text alone', () => {
        expect(parsePostDraftCardPayload({ text: 'gm' })).toEqual({ text: 'gm' });
    });

    it('trims the edges but keeps inner line breaks and spacing', () => {
        expect(parsePostDraftCardPayload({ text: '\n  line one\n\n  line two  \n' })?.text).toBe(
            'line one\n\n  line two',
        );
    });

    it('rejects a missing, empty or non-string text', () => {
        expect(parsePostDraftCardPayload({})).toBeNull();
        expect(parsePostDraftCardPayload({ text: '' })).toBeNull();
        expect(parsePostDraftCardPayload({ text: '  \n ' })).toBeNull();
        expect(parsePostDraftCardPayload({ text: 42 })).toBeNull();
        expect(parsePostDraftCardPayload({ text: ['gm'] })).toBeNull();
    });

    it('rejects a text over the schema limit instead of cutting the post', () => {
        expect(parsePostDraftCardPayload({ text: 'a'.repeat(POST_DRAFT_MAX_TEXT) })).not.toBeNull();
        expect(parsePostDraftCardPayload({ text: 'a'.repeat(POST_DRAFT_MAX_TEXT + 1) })).toBeNull();
    });

    it('rejects an unknown platform or a wrong type', () => {
        expect(parsePostDraftCardPayload({ text: 'gm', platform: 'x' })).toBeNull();
        expect(parsePostDraftCardPayload({ text: 'gm', platform: 'Farcaster' })).toBeNull();
        expect(parsePostDraftCardPayload({ text: 'gm', platform: 1 })).toBeNull();
        expect(parsePostDraftCardPayload({ text: 'gm', title: 2 })).toBeNull();
    });

    it('rejects extra keys and another schema version', () => {
        expect(parsePostDraftCardPayload({ text: 'gm', published: true })).toBeNull();
        expect(parsePostDraftCardPayload({ text: 'gm', ref: 'call-1' })).toBeNull();
        expect(parsePostDraftCardPayload({ text: 'gm', schemaVersion: 2 })).toBeNull();
    });

    it('drops an empty title and clips a long one', () => {
        expect(parsePostDraftCardPayload({ text: 'gm', title: '  ' })).toEqual({ text: 'gm' });
        expect(parsePostDraftCardPayload({ text: 'gm', title: 'a'.repeat(80) })?.title).toBe(`${'a'.repeat(60)}…`);
    });
});

describe('measurePostDraftLength', () => {
    it('counts code points without a platform', () => {
        expect(measurePostDraftLength('gm 👋')).toBe(4);
    });

    it('counts like the Firefly composer per network', () => {
        expect(measurePostDraftLength('你好', 'farcaster')).toBe(6);
        expect(measurePostDraftLength('你好', 'lens')).toBe(4);
        expect(measurePostDraftLength('你好', 'twitter')).toBe(4);
        expect(measurePostDraftLength('héllo', 'twitter')).toBe(5);
        expect(measurePostDraftLength('你好', 'bsky')).toBe(2);
    });
});

describe('countPostDraft', () => {
    it('has no limit without a platform', () => {
        expect(countPostDraft('a'.repeat(400))).toEqual({ length: 400, limit: undefined, over: false });
    });

    it('marks a draft over the platform limit', () => {
        const limit = POST_DRAFT_CHAR_LIMITS.twitter;
        expect(countPostDraft('a'.repeat(limit), 'twitter')).toEqual({ length: limit, limit, over: false });
        expect(countPostDraft('a'.repeat(limit + 1), 'twitter')).toEqual({ length: limit + 1, limit, over: true });
    });

    it('uses the X, Farcaster, Lens and Bluesky limits', () => {
        expect(POST_DRAFT_CHAR_LIMITS).toEqual({ twitter: 280, farcaster: 1024, lens: 5000, bsky: 300 });
    });
});
