import { ALLOWED_IMAGES_MIMES } from '@dimensiondev/constants/computed';
import { FileMimeType } from '@dimensiondev/enums';

import { createLocalMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import type { MediaObject } from '#/types/compose.js';

const ALLOWED_MIMES: ReadonlySet<string> = new Set(ALLOWED_IMAGES_MIMES);

/**
 * Fetches a remote image (e.g. the FW-7696 position share image) into a local MediaObject so it
 * can be attached to the compose editor like a user-selected file. The response type must be one
 * the file picker accepts, so an http(s) URL cannot attach SVG or HTML. A response with no type
 * is still labelled PNG.
 */
export async function fetchImageAsMediaObject(url: string, fileName = 'image.png'): Promise<MediaObject> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch image (${response.status}): ${url}`);
    const blob = await response.blob();
    const mimeType = blob.type.split(';')[0]?.trim().toLowerCase();
    if (mimeType && !ALLOWED_MIMES.has(mimeType)) throw new Error(`Unsupported image type: ${mimeType}`);
    const file = new File([blob], fileName, { type: blob.type || FileMimeType.PNG });
    return createLocalMediaObject(file);
}
