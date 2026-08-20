import { describe, expect, it } from 'vitest';

import {
    assembleLinkPreview,
    collapseWhitespace,
    DESCRIPTION_MAX_CHARS,
    stripWww,
    TITLE_MAX_CHARS,
    truncateText,
} from '#/assembleLinkPreview.js';

describe('stripWww', () => {
    it('drops a leading www. and leaves other hosts alone', () => {
        expect(stripWww('www.journalism.berkeley.edu')).toBe('journalism.berkeley.edu');
        expect(stripWww('journalism.berkeley.edu')).toBe('journalism.berkeley.edu');
    });
});

describe('collapseWhitespace', () => {
    it('squeezes newlines and tabs into single spaces', () => {
        expect(collapseWhitespace('  A new\n  journalism\tclass  ')).toBe('A new journalism class');
    });
});

describe('truncateText', () => {
    it('returns short strings unchanged', () => {
        expect(truncateText('hello', 10)).toBe('hello');
    });

    it('breaks on a word boundary and appends an ellipsis', () => {
        const text = 'A new journalism class covering emerging trends in technologies';
        expect(truncateText(text, 40)).toBe('A new journalism class covering…');
    });
});

describe('assembleLinkPreview', () => {
    const url = new URL('https://www.journalism.berkeley.edu/mask-network-academy-funds-new-class/');

    it('prefers og:title and og:description over body text', () => {
        const preview = assembleLinkPreview(url, {
            ogTitle: 'Mask Network Academy funds new Berkeley Journalism class',
            titleTag: 'Ignored title tag',
            ogDescription: 'A new journalism class covering emerging trends in technologies.',
            bodyText: 'Should not appear when og:description is present.',
        });

        expect(preview.host).toBe('journalism.berkeley.edu');
        expect(preview.title).toBe('Mask Network Academy funds new Berkeley Journalism class');
        expect(preview.description).toBe('A new journalism class covering emerging trends in technologies.');
        expect(preview.url).toBe(url.href);
    });

    it('falls back through twitter / title / heading, then body text', () => {
        const preview = assembleLinkPreview(url, {
            twitterTitle: 'Twitter title',
            heading: 'Heading',
            bodyText: 'Opening paragraph of the article.',
        });

        expect(preview.title).toBe('Twitter title');
        expect(preview.description).toBe('Opening paragraph of the article.');
    });

    it('omits a description that duplicates the title', () => {
        const preview = assembleLinkPreview(url, {
            ogTitle: 'Same',
            ogDescription: 'Same',
        });

        expect(preview.title).toBe('Same');
        expect(preview.description).toBe('');
    });

    it('caps title and description length', () => {
        const preview = assembleLinkPreview(url, {
            ogTitle: 'A'.repeat(TITLE_MAX_CHARS + 40),
            ogDescription: 'word '.repeat(DESCRIPTION_MAX_CHARS),
        });

        expect(preview.title.length).toBeLessThanOrEqual(TITLE_MAX_CHARS + 1);
        expect(preview.description.length).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS + 1);
        expect(preview.title.endsWith('…')).toBe(true);
        expect(preview.description.endsWith('…')).toBe(true);
    });
});
