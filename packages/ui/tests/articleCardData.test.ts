import { describe, expect, it } from 'vitest';

import { parseArticleCardPayload, parseArticleDetail, toExcerpt } from '#/articleCardData.js';

const SITE = 'https://firefly.social';

describe('parseArticleCardPayload', () => {
    it('accepts an id, rejects a missing / malformed one', () => {
        expect(parseArticleCardPayload({ id: 'abc-123_x' })).toEqual({ id: 'abc-123_x' });
        expect(parseArticleCardPayload({})).toBeNull();
        expect(parseArticleCardPayload({ id: 42 })).toBeNull();
        expect(parseArticleCardPayload({ id: 'has space' })).toBeNull();
    });
});

describe('toExcerpt', () => {
    it('strips HTML and markdown and truncates', () => {
        expect(toExcerpt('<p>Hello <strong>world</strong> &amp; friends</p>')).toBe('Hello world & friends');
        expect(toExcerpt('# Heading\n\nSome **bold** and a [link](https://x.com).')).toBe(
            'Heading Some bold and a link.',
        );
        expect(toExcerpt('abcdef', 3)).toBe('abc…');
        expect(toExcerpt('')).toBeUndefined();
        expect(toExcerpt(null)).toBeUndefined();
    });
});

describe('parseArticleDetail', () => {
    it('maps contents_by_ids (data[0]) onto the compact card shape', () => {
        const raw = {
            data: [
                {
                    platform: 'mirror',
                    article_id: 'AbC123',
                    timestamp: '1767225600',
                    cover_img_url: 'https://img/cover.png',
                    content: { title: 'On rollups', body: '<p>Rollups are <em>great</em>.</p>' },
                    contents: { title: '', body: '' },
                    authorship: { displayName: 'vitalik.eth', userName: 'vitalik', avatar: 'https://img/v.png' },
                    displayInfo: {},
                },
            ],
        };
        expect(parseArticleDetail(raw, 'AbC123', SITE)).toEqual({
            title: 'On rollups',
            excerpt: 'Rollups are great.',
            cover: 'https://img/cover.png',
            author: 'vitalik.eth',
            authorAvatar: 'https://img/v.png',
            platform: 'Mirror',
            timestamp: 1767225600 * 1000,
            href: 'https://firefly.social/article/AbC123',
        });
    });

    it('falls back through displayInfo and owner for the author, and accepts a bare object', () => {
        const raw = {
            platform: 'paragraph',
            article_id: 'p1',
            timestamp: '2026-01-05T00:00:00Z',
            cover_img_url: null,
            content: { title: 'Untitled but titled', body: '' },
            contents: {},
            authorship: { contributor: '0xabc' },
            displayInfo: { ensHandle: 'writer.eth', avatarUrl: 'https://img/w.png' },
            paragraph_raw_data: { staticHtml: '<h1>Intro</h1><p>Body text here.</p>' },
        };
        const card = parseArticleDetail(raw, 'p1', SITE)!;
        expect(card.author).toBe('writer.eth');
        expect(card.authorAvatar).toBe('https://img/w.png');
        expect(card.excerpt).toBe('Intro Body text here.');
        expect(card.cover).toBeUndefined();
        expect(card.timestamp).toBe(Date.parse('2026-01-05T00:00:00Z'));
        expect(card.href).toBe('https://firefly.social/article/p1');
    });

    it('returns null for an empty list or a titleless article', () => {
        expect(parseArticleDetail({ data: [] }, 'x', SITE)).toBeNull();
        expect(parseArticleDetail({ data: [{ content: { body: 'x' } }] }, 'x', SITE)).toBeNull();
    });
});
