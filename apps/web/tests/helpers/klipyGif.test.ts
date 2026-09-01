import { describe, expect, test } from 'vitest';

import { buildGifEmbedUri, getKlipyFileSlug, klipyProxyUrl, parseKlipyGifUri } from '#/helpers/klipyGif.js';

const KLIPY_GIF = 'https://static.klipy.com/ii/abc123/73/ac/someFile.gif';

describe('klipyProxyUrl', () => {
    test('routes a KLIPY CDN url through the Bluesky proxy', () => {
        expect(klipyProxyUrl(KLIPY_GIF)).toBe('https://k.gifs.bsky.app/ii/abc123/73/ac/someFile.gif');
    });

    test('leaves other hosts untouched', () => {
        expect(klipyProxyUrl('https://media.tenor.com/nsAAAAC/name.gif')).toBe(
            'https://media.tenor.com/nsAAAAC/name.gif',
        );
        expect(klipyProxyUrl('not a url')).toBe('not a url');
    });
});

describe('getKlipyFileSlug', () => {
    test('strips the directory and extension', () => {
        expect(getKlipyFileSlug('https://static.klipy.com/ii/abc123/73/ac/slugA.mp4')).toBe('slugA');
    });

    test('returns undefined without a usable filename', () => {
        expect(getKlipyFileSlug(undefined)).toBeUndefined();
        expect(getKlipyFileSlug('https://static.klipy.com/ii/abc123/73/ac/')).toBeUndefined();
    });
});

describe('buildGifEmbedUri', () => {
    test('appends dimensions and KLIPY video slugs', () => {
        expect(
            buildGifEmbedUri(KLIPY_GIF, {
                width: 300,
                height: 200,
                slugs: { mp4: 'slugA', webm: 'slugB' },
            }),
        ).toBe(`${KLIPY_GIF}?hh=200&ww=300&mp4=slugA&webm=slugB`);
    });

    test('omits slugs for non-KLIPY hosts', () => {
        expect(
            buildGifEmbedUri('https://media.tenor.com/nsAAAAC/name.gif', {
                width: 300,
                height: 200,
                slugs: { mp4: 'slugA' },
            }),
        ).toBe('https://media.tenor.com/nsAAAAC/name.gif?hh=200&ww=300');
    });
});

describe('parseKlipyGifUri', () => {
    test('prefers mp4 for the widest browser codec support', () => {
        expect(parseKlipyGifUri(`${KLIPY_GIF}?hh=200&ww=300&mp4=slugA&webm=slugB`)).toEqual({
            uri: 'https://k.gifs.bsky.app/ii/abc123/73/ac/slugA.mp4',
            width: 300,
            height: 200,
        });
    });

    test('falls back to webm when only that slug is present', () => {
        expect(parseKlipyGifUri(`${KLIPY_GIF}?hh=200&ww=300&webm=slugB`)).toEqual({
            uri: 'https://k.gifs.bsky.app/ii/abc123/73/ac/slugB.webm',
            width: 300,
            height: 200,
        });
    });

    test.each([
        ['missing ww', `${KLIPY_GIF}?hh=200&mp4=slugA`],
        ['missing dimensions', `${KLIPY_GIF}?mp4=slugA`],
        ['non-positive dimensions', `${KLIPY_GIF}?hh=0&ww=300&mp4=slugA`],
        ['missing video slugs', `${KLIPY_GIF}?hh=200&ww=300`],
        ['not an /ii/ path', 'https://static.klipy.com/other/path.gif?hh=200&ww=300&mp4=slugA'],
        ['another host', 'https://media.tenor.com/nsAAAAC/name.gif?hh=200&ww=300&mp4=slugA'],
    ])('returns null for %s', (_, uri) => {
        expect(parseKlipyGifUri(uri)).toBeNull();
    });
});
