import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchImageAsMediaObject } from '#/helpers/fetchImageAsMediaObject.js';

describe('fetchImageAsMediaObject', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('wraps the fetched blob into a local MediaObject', async () => {
        const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(blob, { status: 200 })));

        const media = await fetchImageAsMediaObject('https://example.com/share.png', 'share.png');
        expect(media.file.name).toBe('share.png');
        expect(media.mimeType).toBe('image/png');
        expect(media.id).toBeTruthy();
    });

    it('accepts an allowed type with parameters', async () => {
        const headers = { 'Content-Type': 'IMAGE/PNG; charset=binary' };
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new Uint8Array([1]), { headers })));

        await expect(fetchImageAsMediaObject('https://example.com/a.png')).resolves.toBeTruthy();
    });

    it('falls back to PNG when the response has no type', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(new Blob([new Uint8Array([1])]))));

        const media = await fetchImageAsMediaObject('https://example.com/a');
        expect(media.mimeType).toBe('image/png');
    });

    it.each(['image/svg+xml', 'text/html', 'application/octet-stream'])('refuses a %s response', async (type) => {
        const blob = new Blob(['<svg></svg>'], { type });
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(blob, { status: 200 })));

        await expect(fetchImageAsMediaObject('https://example.com/a.png')).rejects.toThrow('Unsupported image type');
    });

    it('throws when the image cannot be fetched', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })));

        await expect(fetchImageAsMediaObject('https://example.com/missing.png')).rejects.toThrow();
    });

    it('decodes base64 image data URLs locally without calling fetch', async () => {
        const fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);

        const media = await fetchImageAsMediaObject('data:image/png;base64,AQID', 'card.png');
        expect(fetchMock).not.toHaveBeenCalled();
        expect(media.file.name).toBe('card.png');
        expect(media.mimeType).toBe('image/png');
        expect(Array.from(new Uint8Array(await media.file.arrayBuffer()))).toEqual([1, 2, 3]);
    });

    it.each(['data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', 'data:text/html;base64,PGh0bWw+'])(
        'refuses disallowed data URL %s',
        async (url) => {
            await expect(fetchImageAsMediaObject(url)).rejects.toThrow('Unsupported image type');
        },
    );
});
