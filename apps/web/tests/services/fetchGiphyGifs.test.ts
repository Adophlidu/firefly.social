import { MediaSource } from '@dimensiondev/enums';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@dimensiondev/workers-client', () => ({
    gifWorker: { gif: { giphy: { $get: get } } },
}));

import { createGifMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { toGifPickerItem } from '#/helpers/toGifPickerItem.js';
import { fetchGiphyPage, formatGiphyGif, resolveGiphyNextOffset } from '#/services/fetchGiphyGifs.js';

const ORIGINAL = {
    url: 'https://media.giphy.com/media/abc/giphy.gif',
    width: '480',
    height: '270',
    size: '2048000',
};

describe('formatGiphyGif', () => {
    test('normalizes a GIPHY result into the picker shape', () => {
        const gif = formatGiphyGif({
            id: 'abc',
            title: 'a chatty cat',
            images: {
                original: ORIGINAL,
                fixed_width: {
                    url: 'https://media.giphy.com/media/abc/200w.gif',
                    webp: 'https://media.giphy.com/media/abc/200w.webp',
                    width: '200',
                    height: '113',
                },
            },
        });

        expect(gif).toMatchObject({
            id: 'abc',
            title: 'a chatty cat',
            source: MediaSource.Giphy,
        });
        // The post gets the full-size original, and the size limit is checked against it.
        expect(gif?.images.original).toEqual({ url: ORIGINAL.url, width: 480, height: 270, size: '2048000' });
        // The grid gets the cheap animated rendition, webp preferred.
        expect(gif?.images.preview_gif.url).toBe('https://media.giphy.com/media/abc/200w.webp');
        // GIPHY has no still frame worth uploading, unlike KLIPY.
        expect(gif?.images.preview).toBeUndefined();
    });

    test('falls back through the cheaper renditions down to the original', () => {
        const withPreviewGif = formatGiphyGif({
            id: 'abc',
            images: { original: ORIGINAL, preview_gif: { url: 'https://media.giphy.com/media/abc/preview.gif' } },
        });
        expect(withPreviewGif?.images.preview_gif.url).toBe('https://media.giphy.com/media/abc/preview.gif');

        const originalOnly = formatGiphyGif({ id: 'abc', images: { original: ORIGINAL } });
        expect(originalOnly?.images.preview_gif.url).toBe(ORIGINAL.url);
        // GIPHY omits the title on some results; the picker must not choke on it.
        expect(originalOnly?.title).toBe('');
    });

    test('ignores results without a usable original', () => {
        expect(formatGiphyGif({ id: 'abc', images: {} })).toBeNull();
        expect(formatGiphyGif({ images: { original: ORIGINAL } })).toBeNull();
    });
});

describe('resolveGiphyNextOffset', () => {
    test('advances by the number of results the page returned', () => {
        expect(resolveGiphyNextOffset(0, 24, 500)).toBe(24);
        expect(resolveGiphyNextOffset(24, 24, 500)).toBe(48);
    });

    test('stops once the listing is exhausted', () => {
        expect(resolveGiphyNextOffset(480, 20, 500)).toBeNull();
        expect(resolveGiphyNextOffset(24, 0, 500)).toBeNull();
    });

    test('keeps paging when GIPHY does not report a total', () => {
        expect(resolveGiphyNextOffset(24, 24, undefined)).toBe(48);
    });

    test('stops at the deepest offset the worker accepts', () => {
        // Past 4999 the worker clamps, so the "next" page would repeat the last
        // one, and a five-digit offset is rejected by its schema outright.
        expect(resolveGiphyNextOffset(4980, 24, 100_000)).toBeNull();
        expect(resolveGiphyNextOffset(4975, 24, 100_000)).toBe(4999);
    });
});

describe('fetchGiphyPage', () => {
    beforeEach(() => {
        get.mockReset();
        get.mockResolvedValue({ ok: true, json: async () => ({ data: [], pagination: { count: 0 } }) });
    });

    test('truncates a pasted essay to the length the worker accepts', async () => {
        await fetchGiphyPage({ type: 'gifs', q: `  ${'a'.repeat(400)}  ` });

        const [{ query }] = get.mock.calls[0];
        expect(query.q).toHaveLength(100);
    });

    test('sends the trending listing for a blank term', async () => {
        await fetchGiphyPage({ type: 'stickers', q: '   ' });

        expect(get.mock.calls[0][0].query).toMatchObject({ type: 'stickers', q: undefined, offset: undefined });
    });

    test('forwards the abort signal and the paging offset', async () => {
        const signal = new AbortController().signal;

        await fetchGiphyPage({ q: 'cat', offset: 48, signal });

        expect(get).toHaveBeenCalledWith({ query: { type: undefined, q: 'cat', offset: '48' } }, { init: { signal } });
    });
});

describe('picked GIPHY gif round trip', () => {
    test('survives the picker and the composer with the posted url intact', () => {
        const gif = formatGiphyGif({ id: 'abc', title: 'cat', images: { original: ORIGINAL } })!;

        const item = toGifPickerItem(gif);
        expect(item).toMatchObject({ id: 'abc', title: 'cat', originalUrl: ORIGINAL.url, width: 480, height: 270 });
        // The provider payload rides along untouched for the composer's own mapping.
        expect(item.raw).toBe(gif);

        const media = createGifMediaObject(item.raw);
        expect(media.urls?.[MediaSource.Giphy]).toBe(ORIGINAL.url);
        // Only KLIPY/Tenor carry a still frame worth uploading as a thumb.
        expect(media.thumb).toBeUndefined();
    });
});
