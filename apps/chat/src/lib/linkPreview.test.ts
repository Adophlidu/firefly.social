import { markdownLinkView } from '@dimensiondev/ui/markdownLinkView';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
    fetchLinkPreview,
    overlayLinkPreview,
    parseLinkPreviewResponse,
    resetLinkPreviewCache,
} from '#/lib/linkPreview.js';

afterEach(() => {
    resetLinkPreviewCache();
    vi.unstubAllGlobals();
});

describe('parseLinkPreviewResponse', () => {
    it('reads a successful worker payload', () => {
        expect(
            parseLinkPreviewResponse({
                success: true,
                data: {
                    url: 'https://journalism.berkeley.edu/class/',
                    host: 'journalism.berkeley.edu',
                    title: 'Mask Network Academy funds new Berkeley Journalism class',
                    description: 'A new journalism class covering emerging trends.',
                },
            }),
        ).toEqual({
            url: 'https://journalism.berkeley.edu/class/',
            host: 'journalism.berkeley.edu',
            title: 'Mask Network Academy funds new Berkeley Journalism class',
            description: 'A new journalism class covering emerging trends.',
        });
    });

    it('rejects failed or shapeless payloads', () => {
        expect(parseLinkPreviewResponse({ success: false, error: { message: 'nope' } })).toBeNull();
        expect(parseLinkPreviewResponse({ success: true, data: { title: 'only' } })).toBeNull();
        expect(parseLinkPreviewResponse(null)).toBeNull();
    });

    it('treats missing title and description as empty strings', () => {
        expect(
            parseLinkPreviewResponse({
                success: true,
                data: { url: 'https://example.com/', host: 'example.com' },
            }),
        ).toMatchObject({ title: '', description: '' });
    });
});

describe('overlayLinkPreview', () => {
    const href = 'https://www.journalism.berkeley.edu/mask-network-academy-funds-new-berkeley-journalism-class/';
    const local = markdownLinkView(href, href);
    if (!local) throw new Error('expected a local view');

    it('replaces slug fallbacks with worker title and description', () => {
        const overlaid = overlayLinkPreview(local, {
            url: href,
            host: 'journalism.berkeley.edu',
            title: 'Mask Network Academy funds new Berkeley Journalism class | UC Berkeley Journalism',
            description: 'A new journalism class covering emerging trends in technologies.',
        });
        expect(overlaid.previewTitle).toContain('UC Berkeley Journalism');
        expect(overlaid.previewDescription).toContain('emerging trends');
        expect(overlaid.previewHost).toBe('journalism.berkeley.edu');
        expect(overlaid.chipLabel).toBe('journalism.berkeley.edu');
    });

    it('keeps the local slug when the worker only returns a host', () => {
        const overlaid = overlayLinkPreview(local, {
            url: href,
            host: 'journalism.berkeley.edu',
            title: '',
            description: '',
        });
        expect(overlaid.previewTitle).toBe(local.previewTitle);
        expect(overlaid.previewDescription).toBe(local.previewDescription);
    });

    it('drops the href-path fallback once a real title arrives without a description', () => {
        const bare = markdownLinkView('https://example.com/x', 'example.com');
        if (!bare) throw new Error('expected a local view');
        const overlaid = overlayLinkPreview(bare, {
            url: 'https://example.com/x',
            host: 'example.com',
            title: 'Example Domain',
            description: '',
        });
        expect(overlaid.previewTitle).toBe('Example Domain');
        expect(overlaid.previewDescription).toBeUndefined();
    });
});

describe('fetchLinkPreview', () => {
    it('dedupes concurrent requests for the same href', async () => {
        const fetchMock = vi.fn(async () => ({
            ok: true,
            json: async () => ({
                success: true,
                data: {
                    url: 'https://example.com/a',
                    host: 'example.com',
                    title: 'Example',
                    description: 'Lead paragraph.',
                },
            }),
        }));
        vi.stubGlobal('fetch', fetchMock);

        const href = 'https://example.com/a';
        const [first, second] = await Promise.all([fetchLinkPreview(href), fetchLinkPreview(href)]);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(first?.title).toBe('Example');
        expect(second?.title).toBe('Example');
        expect(await fetchLinkPreview(href)).toEqual(first);
        expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it('does not cache a failed lookup', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce({ ok: false, json: async () => ({}) })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    success: true,
                    data: { url: 'https://example.com/b', host: 'example.com', title: 'Later', description: '' },
                }),
            });
        vi.stubGlobal('fetch', fetchMock);

        const href = 'https://example.com/b';
        expect(await fetchLinkPreview(href)).toBeNull();
        expect(await fetchLinkPreview(href)).toMatchObject({ title: 'Later' });
        expect(fetchMock).toHaveBeenCalledTimes(2);
    });
});
