import { describe, expect, test } from 'vitest';

import { formatDmGif } from '#/services/fetchDmGifs.js';

describe('formatDmGif', () => {
    test('uses the downsized URL and fixed-width preview', () => {
        expect(
            formatDmGif({
                id: 'gif-1',
                images: {
                    downsized: { url: 'https://media.example/full.gif' },
                    fixed_width: {
                        webp: 'https://media.example/preview.webp',
                        width: '240',
                        height: '160',
                    },
                },
            }),
        ).toEqual({
            id: 'gif-1',
            url: 'https://media.example/full.gif',
            preview: 'https://media.example/preview.webp',
            width: 240,
            height: 160,
        });
    });

    test('falls back to the original webp when there is no downsized rendition', () => {
        expect(
            formatDmGif({
                id: 'gif-2',
                images: {
                    original: {
                        webp: 'https://media.example/original.webp',
                        url: 'https://media.example/original.gif',
                        width: '480',
                        height: '270',
                    },
                },
            }),
        ).toEqual({
            id: 'gif-2',
            url: 'https://media.example/original.webp',
            preview: 'https://media.example/original.webp',
            width: 480,
            height: 270,
        });
    });

    test('falls back to the original URL when no webp rendition is offered', () => {
        expect(
            formatDmGif({
                id: 'gif-3',
                images: { original: { url: 'https://media.example/original.gif' } },
            }),
        ).toEqual({
            id: 'gif-3',
            url: 'https://media.example/original.gif',
            preview: 'https://media.example/original.gif',
            width: 200,
            height: 200,
        });
    });

    test('ignores results without usable media', () => {
        expect(formatDmGif({ id: 'gif-4', images: {} })).toBeNull();
    });
});
