import { FileMimeType } from '@dimensiondev/enums';

import type { MediaObject } from '#/types/compose.js';

/** GIFs would lose their animation, Lucky drop covers are generated, and restored drafts have no local bytes. */
export function isCroppableImage(image: MediaObject) {
    if (image.isRpPayloadImage) return false;
    const file = image.originalFile ?? image.file;
    if (!file.size || !file.type.startsWith('image/')) return false;
    return file.type !== FileMimeType.GIF;
}
