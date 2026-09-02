import type { GifItem } from '@dimensiondev/ui/gifPickerTypes';

import type { PickedGif } from '#/types/gif.js';

/**
 * Adapts a picked GIF to the shared picker's neutral item shape. The whole
 * `PickedGif` rides along in `raw`, so the composer gets the provider payload
 * (source, still frame, KLIPY slugs) back untouched from `onSelect`.
 */
export function toGifPickerItem(gif: PickedGif): GifItem<PickedGif> {
    return {
        id: gif.id,
        title: gif.title,
        previewUrl: gif.images.preview_gif.url,
        originalUrl: gif.images.original.url,
        width: gif.images.original.width,
        height: gif.images.original.height,
        raw: gif,
    };
}
