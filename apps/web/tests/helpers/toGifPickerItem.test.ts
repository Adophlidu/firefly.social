import { MediaSource } from '@dimensiondev/enums';
import { describe, expect, test } from 'vitest';

import { toGifPickerItem } from '#/helpers/toGifPickerItem.js';
import type { PickedGif } from '#/types/gif.js';

const GIF: PickedGif = {
    id: 'gif-1',
    title: 'a chatty cat',
    source: MediaSource.Klipy,
    images: {
        original: { url: 'https://example.com/original.gif', width: 480, height: 270, size: '2048' },
        preview: { url: 'https://example.com/still.jpg', width: 480, height: 270 },
        preview_gif: { url: 'https://example.com/tiny.gif', width: 220, height: 124 },
    },
    slugs: { mp4: 'mp4Slug' },
};

describe('toGifPickerItem', () => {
    test('shows the thumbnail in the grid but keeps the original as the posted url', () => {
        expect(toGifPickerItem(GIF)).toMatchObject({
            id: 'gif-1',
            title: 'a chatty cat',
            previewUrl: 'https://example.com/tiny.gif',
            originalUrl: 'https://example.com/original.gif',
            // Dimensions describe the GIF that gets posted, not the thumbnail.
            width: 480,
            height: 270,
        });
    });

    test('round-trips the provider payload untouched so the composer keeps source and slugs', () => {
        expect(toGifPickerItem(GIF).raw).toBe(GIF);
    });
});
