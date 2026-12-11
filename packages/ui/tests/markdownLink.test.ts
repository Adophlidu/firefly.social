import { describe, expect, it } from 'vitest';

import { chipFaviconCandidates, chipFaviconUrl, markdownLinkView } from '#/markdownLinkView.js';

describe('markdownLinkView', () => {
    it('returns null for mailto and unparsable hrefs', () => {
        expect(markdownLinkView('mailto:dev@example.com', 'dev@example.com')).toBeNull();
        expect(markdownLinkView('not-a-url', 'x')).toBeNull();
    });

    it('keeps ordinary body links as plain text (no favicon pill)', () => {
        const href = 'https://journalism.berkeley.edu/mask-network-academy-funds-new-class/';
        expect(markdownLinkView(href, href)).toMatchObject({
            chip: false,
            cite: undefined,
            chipLabel: 'journalism.berkeley.edu',
        });
        expect(markdownLinkView(href, 'journalism.berkeley.edu')?.chip).toBe(false);
        expect(markdownLinkView('https://mask.io/about', 'Mask Network')).toMatchObject({
            chip: false,
            chipLabel: 'Mask Network',
            previewTitle: 'Mask Network',
            previewHost: 'mask.io',
        });
    });

    it('builds a cite capsule from the cite: title prefix and optional +N', () => {
        const view = markdownLinkView('https://aqi.example/wenzhou', 'aqi.example|+1', 'cite:Wenzhou air quality');
        expect(view).toMatchObject({
            cite: true,
            chip: true,
            chipLabel: 'aqi.example',
            extraCount: 1,
            faviconUrl: 'https://aqi.example/wenzhou',
            previewTitle: 'Wenzhou air quality',
            previewHost: 'aqi.example',
        });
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
        expect(view?.chip).toBe(false);
    });

    it('falls back to the href when the title is only the hostname', () => {
        const href = 'https://example.com/x';
        const view = markdownLinkView(href, 'example.com');
        expect(view?.previewTitle).toBe('example.com');
        expect(view?.previewDescription).toBe(href);
    });
});

describe('chipFaviconCandidates', () => {
    it('prefers Favicon V2 then legacy s2', () => {
        expect(chipFaviconCandidates('journalism.berkeley.edu')).toEqual([
            'https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https%3A%2F%2Fjournalism.berkeley.edu%2F&size=32&drop_404_icon=true',
            'https://www.google.com/s2/favicons?domain=journalism.berkeley.edu&sz=32',
        ]);
        expect(chipFaviconUrl('journalism.berkeley.edu')).toBe(
            'https://t0.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https%3A%2F%2Fjournalism.berkeley.edu%2F&size=32&drop_404_icon=true',
        );
    });

    it('uses the page origin for V2 when given a full URL', () => {
        expect(chipFaviconCandidates('https://aqi.example/wenzhou')[0]).toContain('url=https%3A%2F%2Faqi.example%2F');
    });

    it('returns an empty list for an empty host', () => {
        expect(chipFaviconCandidates('')).toEqual([]);
        expect(chipFaviconUrl('')).toBeUndefined();
    });
});
