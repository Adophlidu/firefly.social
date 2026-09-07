import { describe, expect, test } from 'vitest';

import { dedupeFarcasterEmbeds, resolveEmbedDedupeKey } from '#/helpers/dedupeFarcasterEmbeds.js';

const RAW = 'https://eirrann.art/studio-notes/f/terra-fracta-|-the-workflow';
const ENCODED = 'https://eirrann.art/studio-notes/f/terra-fracta-%7C-the-workflow';
const ENCODED_LOWER = 'https://eirrann.art/studio-notes/f/terra-fracta-%7c-the-workflow';

describe('resolveEmbedDedupeKey', () => {
    test('collapses raw, upper- and lower-case percent-encoded spellings of the same link', () => {
        const key = resolveEmbedDedupeKey(RAW);
        expect(resolveEmbedDedupeKey(ENCODED)).toBe(key);
        expect(resolveEmbedDedupeKey(ENCODED_LOWER)).toBe(key);
    });

    test('adds the https:// scheme so bare and absolute forms match', () => {
        expect(resolveEmbedDedupeKey('eirrann.art/a|b')).toBe(resolveEmbedDedupeKey('https://eirrann.art/a|b'));
    });

    test('keeps distinct links distinct', () => {
        expect(resolveEmbedDedupeKey('https://a.com/one')).not.toBe(resolveEmbedDedupeKey('https://a.com/two'));
    });

    test('does not throw on empty or unparseable input', () => {
        expect(resolveEmbedDedupeKey('')).toBe('');
        expect(() => resolveEmbedDedupeKey('not a url')).not.toThrow();
        expect(() => resolveEmbedDedupeKey('https://a.com/100%off')).not.toThrow();
    });
});

describe('dedupeFarcasterEmbeds', () => {
    test('drops the percent-encoded duplicate of a text link (the FW bug)', () => {
        expect(dedupeFarcasterEmbeds([{ url: ENCODED }, { url: RAW }])).toEqual([{ url: ENCODED }]);
    });

    test('keeps the first entry and preserves order for genuine distinct embeds', () => {
        const embeds = [
            { url: 'https://a.com/frame', title: 'frame' },
            { url: 'https://a.com/frame' },
            { url: 'https://b.com/og', title: 'og' },
        ];
        expect(dedupeFarcasterEmbeds(embeds)).toEqual([
            { url: 'https://a.com/frame', title: 'frame' },
            { url: 'https://b.com/og', title: 'og' },
        ]);
    });

    test('returns an empty array unchanged', () => {
        expect(dedupeFarcasterEmbeds([])).toEqual([]);
    });
});
