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
});
