import { MediaSource } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { buildGifEmbedUri, parseKlipyGifUri } from '#/helpers/klipyGif.js';
import { createGifMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import { formatKlipyGif, type KlipyGif } from '#/services/fetchKlipyGifs.js';

const BASE = 'https://static.klipy.com/ii/abc123/73/ac';

function createKlipyGif(overrides: Partial<KlipyGif> = {}): KlipyGif {
    return {
        id: '2484942301552561',
        title: 'A Chatty Cat',
        content_description: 'chatty cat waving',
        url: `${BASE}/original.gif`,
        media_formats: {
            gif: { url: `${BASE}/gifSlug.gif`, dims: [498, 376], duration: 0, size: 609031 },
            tinygif: { url: `${BASE}/tinySlug.gif`, dims: [220, 166], duration: 0, size: 21719 },
            preview: { url: `${BASE}/previewSlug.jpg`, dims: [498, 376], duration: 0, size: 20363 },
            mp4: { url: `${BASE}/mp4Slug.mp4`, dims: [498, 376], duration: 0, size: 30000 },
            webm: { url: `${BASE}/webmSlug.webm`, dims: [498, 376], duration: 0, size: 17006 },
        },
        ...overrides,
    };
}

describe('formatKlipyGif', () => {
    test('normalizes a KLIPY gif into the shared picker shape', () => {
        const gif = formatKlipyGif(createKlipyGif());

        expect(gif).toMatchObject({
            id: '2484942301552561',
            source: MediaSource.Klipy,
            // content_description wins over title, matching the official Bluesky app.
            title: 'chatty cat waving',
            slugs: { mp4: 'mp4Slug', webm: 'webmSlug' },
        });
        expect(gif?.images.original).toMatchObject({ url: `${BASE}/gifSlug.gif`, width: 498, height: 376 });
        expect(gif?.images.preview?.url).toBe(`${BASE}/previewSlug.jpg`);
        // Grid thumbnails are proxied so browsing never hits KLIPY directly.
        expect(gif?.images.preview_gif.url).toBe('https://k.gifs.bsky.app/ii/abc123/73/ac/tinySlug.gif');
    });

    test('falls back to title when there is no content description', () => {
        expect(formatKlipyGif(createKlipyGif({ content_description: '' }))?.title).toBe('A Chatty Cat');
    });

    test('leaves slugs undefined when KLIPY returns no video formats', () => {
        const { mp4, webm, ...media_formats } = createKlipyGif().media_formats;
        expect(formatKlipyGif(createKlipyGif({ media_formats }))?.slugs).toEqual({
            mp4: undefined,
            webm: undefined,
        });
    });
});

describe('picked KLIPY gif round trip', () => {
    test('survives the composer and comes back as a playable video', () => {
        const gif = formatKlipyGif(createKlipyGif())!;
        const media = createGifMediaObject(gif);

        expect(media.urls?.[MediaSource.Klipy]).toBe(`${BASE}/gifSlug.gif`);
        // The still frame is what gets uploaded as the Bluesky embed thumb blob.
        expect(media.thumb).toBe(`${BASE}/previewSlug.jpg`);
        expect(media.gifPlayerSlugs).toEqual({ mp4: 'mp4Slug', webm: 'webmSlug' });

        const uri = buildGifEmbedUri(media.urls![MediaSource.Klipy]!, {
            width: media.width,
            height: media.height,
            slugs: media.gifPlayerSlugs,
        });
        expect(uri).toBe(`${BASE}/gifSlug.gif?hh=376&ww=498&mp4=mp4Slug&webm=webmSlug`);

        expect(parseKlipyGifUri(uri)).toEqual({
            uri: 'https://k.gifs.bsky.app/ii/abc123/73/ac/mp4Slug.mp4',
            width: 498,
            height: 376,
        });
    });
});
