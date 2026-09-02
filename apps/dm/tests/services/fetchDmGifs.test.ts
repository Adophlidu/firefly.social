import { beforeEach, describe, expect, test, vi } from 'vitest';

import { fetchDmGifs, formatDmGif } from '#/services/fetchDmGifs.js';

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock('@dimensiondev/workers-client', () => ({
    gifWorker: { gif: { giphy: { $get: get } } },
}));

function createWorkerResponse(count: number, totalCount: number) {
    return {
        ok: true,
        json: async () => ({
            data: Array.from({ length: count }, (_, index) => ({
                id: `gif-${index}`,
                images: { original: { url: `https://media.example/${index}.gif` } },
            })),
            pagination: { count, total_count: totalCount },
        }),
    };
}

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

describe('fetchDmGifs', () => {
    beforeEach(() => {
        get.mockReset();
        get.mockResolvedValue(createWorkerResponse(2, 100));
    });

    test('asks for the trending listing and omits the offset on the first page', async () => {
        const signal = new AbortController().signal;

        const page = await fetchDmGifs('  ', { signal });

        expect(get).toHaveBeenCalledWith(
            { query: { type: undefined, q: undefined, offset: undefined } },
            { init: { signal } },
        );
        expect(page.data).toHaveLength(2);
    });

    test('pages by offset and reports where the next page starts', async () => {
        const page = await fetchDmGifs('cat', { offset: 24 });

        expect(get).toHaveBeenCalledWith(
            { query: { type: undefined, q: 'cat', offset: '24' } },
            { init: { signal: undefined } },
        );
        expect(page.nextOffset).toBe(26);
    });

    test('stops paging at the end of the listing', async () => {
        get.mockResolvedValue(createWorkerResponse(2, 26));

        expect((await fetchDmGifs('cat', { offset: 24 })).nextOffset).toBeNull();
    });

    test('throws when the worker rejects the request', async () => {
        get.mockResolvedValue({ ok: false, status: 502 });

        await expect(fetchDmGifs('cat')).rejects.toThrow('Failed to fetch GIFs (status 502)');
    });
});
