import { describe, expect, it } from 'vitest';

import { chipFaviconCandidates, chipFaviconUrl, markdownLinkView } from '#/markdownLinkView.js';

describe('markdownLinkView', () => {
    it('returns null for mailto and unparsable hrefs', () => {
        expect(markdownLinkView('mailto:dev@example.com', 'dev@example.com')).toBeNull();
        expect(markdownLinkView('not-a-url', 'x')).toBeNull();
    });

    it('describes body links by their text, or the host when the text is the URL', () => {
        const href = 'https://journalism.berkeley.edu/mask-network-academy-funds-new-class/';
        expect(markdownLinkView(href, href)).toMatchObject({ chipLabel: 'journalism.berkeley.edu' });
        expect(markdownLinkView('https://mask.io/about', 'Mask Network')).toMatchObject({
            chipLabel: 'Mask Network',
            previewTitle: 'Mask Network',
            previewHost: 'mask.io',
        });
    });

    it('never turns a body link into a citation, whatever its label or title', () => {
        for (const view of [
            markdownLinkView('https://aqi.example/wenzhou', '1', 'Wenzhou air quality'),
            markdownLinkView('https://aqi.example/wenzhou', 'aqi.example|+1', 'cite:Wenzhou air quality'),
        ]) {
            expect(view).not.toHaveProperty('cite');
            expect(view).not.toHaveProperty('chip');
        }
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
