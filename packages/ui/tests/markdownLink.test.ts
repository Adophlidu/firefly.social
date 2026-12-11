import { describe, expect, it } from 'vitest';

import { chipFaviconUrl, markdownLinkView } from '#/markdownLinkView.js';

describe('markdownLinkView', () => {
    it('returns null for mailto and unparsable hrefs', () => {
        expect(markdownLinkView('mailto:dev@example.com', 'dev@example.com')).toBeNull();
        expect(markdownLinkView('not-a-url', 'x')).toBeNull();
    });

    it('chips autolinks, host labels, numeric citations, and domain-like text', () => {
        const href = 'https://journalism.berkeley.edu/mask-network-academy-funds-new-class/';
        expect(markdownLinkView(href, href)?.chip).toBe(true);
        expect(markdownLinkView(href, 'journalism.berkeley.edu')?.chip).toBe(true);
        expect(markdownLinkView(href, 'www.journalism.berkeley.edu')?.chip).toBe(true);
        expect(markdownLinkView(href, '1')?.chip).toBe(true);
        expect(markdownLinkView(href, '[2]')?.chip).toBe(true);
        expect(markdownLinkView('https://iq.wiki/suji', 'iq.wiki')?.chipLabel).toBe('iq.wiki');
    });

    it('pills descriptive phrases with the authored label', () => {
        const view = markdownLinkView('https://mask.io/about', 'Mask Network');
        expect(view).toMatchObject({
            chip: true,
            chipLabel: 'Mask Network',
            previewTitle: 'Mask Network',
            previewHost: 'mask.io',
        });
    });

    it('strips www and prefers a slug title on bare citations', () => {
        const view = markdownLinkView(
            'https://www.journalism.berkeley.edu/mask-network-academy-funds-new-berkeley-journalism-class/',
            'https://www.journalism.berkeley.edu/mask-network-academy-funds-new-berkeley-journalism-class/',
        );
        expect(view).toMatchObject({
            chip: true,
            chipLabel: 'journalism.berkeley.edu',
            previewTitle: 'Mask Network Academy Funds New Berkeley Journalism Class',
            previewHost: 'journalism.berkeley.edu',
        });
        expect(view?.previewDescription).toBeUndefined();
    });

    it('uses a numbered footnote mark when a numeric label has a title', () => {
        const view = markdownLinkView('https://aqi.example/wenzhou', '1', 'Wenzhou air quality');
        expect(view).toMatchObject({
            cite: true,
            chip: true,
            chipLabel: '1',
            previewTitle: 'Wenzhou air quality',
            previewHost: 'aqi.example',
        });
        expect(markdownLinkView('#cite-1', '1', 'Wenzhou air quality')).toMatchObject({
            cite: true,
            chip: true,
            chipLabel: '1',
            previewTitle: 'Wenzhou air quality',
            previewHost: '',
        });
    });

    it('uses the markdown title attribute when present', () => {
        const view = markdownLinkView('https://example.com/a-long-enough-slug-here', 'example.com', 'Official page');
        expect(view?.previewTitle).toBe('Official page');
    });

    it('falls back to the href when the title is only the hostname', () => {
        const href = 'https://example.com/x';
        const view = markdownLinkView(href, 'example.com');
        expect(view?.previewTitle).toBe('example.com');
        expect(view?.previewDescription).toBe(href);
    });
});

describe('chipFaviconUrl', () => {
    it('builds a Google favicon URL for a hostname', () => {
        expect(chipFaviconUrl('journalism.berkeley.edu')).toBe(
            'https://www.google.com/s2/favicons?domain=journalism.berkeley.edu&sz=32',
        );
    });

    it('returns undefined for an empty host', () => {
        expect(chipFaviconUrl('')).toBeUndefined();
    });
});
