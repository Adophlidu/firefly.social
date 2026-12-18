import { ALLOWED_IMAGES_MIMES } from '@dimensiondev/constants/computed';
import { FileMimeType } from '@dimensiondev/enums';

import { createLocalMediaObject } from '#/helpers/resolveMediaObjectUrl.js';
import type { MediaObject } from '#/types/compose.js';

const ALLOWED_MIMES: ReadonlySet<string> = new Set(ALLOWED_IMAGES_MIMES);
const BASE64_DATA_URL = /^data:([^;,]+);base64,([\s\S]+)$/i;

function decodeBase64DataUrl(url: string, fileName: string): MediaObject {
    const match = BASE64_DATA_URL.exec(url);
    const rawMime = match?.[1];
    const base64 = match?.[2];
    if (!rawMime || !base64) throw new Error('Unsupported image data URL');
    const mimeType = rawMime.trim().toLowerCase();
    if (!ALLOWED_MIMES.has(mimeType)) throw new Error(`Unsupported image type: ${mimeType}`);

    const binary = atob(base64.replace(/\s+/g, ''));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }

    const file = new File([bytes], fileName, { type: mimeType });
    return createLocalMediaObject(file);
}

/**
 * Fetches a remote image (e.g. the FW-7696 position share image) or decodes a base64 image data
 * URL into a local MediaObject so it can be attached to the compose editor like a user-selected
 * file. Data URLs are decoded directly instead of calling `fetch()`, which CSP `connect-src`
 * blocks when `data:` is not allow-listed. The type must be one the file picker accepts, so an
 * http(s) or data URL cannot attach SVG or HTML. A remote response with no type is labelled PNG.
 */
export async function fetchImageAsMediaObject(url: string, fileName = 'image.png'): Promise<MediaObject> {
    if (url.toLowerCase().startsWith('data:')) {
        return decodeBase64DataUrl(url, fileName);
    }

    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to fetch image (${response.status}): ${url}`);
    const blob = await response.blob();
    const mimeType = blob.type.split(';')[0]?.trim().toLowerCase();
    if (mimeType && !ALLOWED_MIMES.has(mimeType)) throw new Error(`Unsupported image type: ${mimeType}`);
    const file = new File([blob], fileName, { type: blob.type || FileMimeType.PNG });
    return createLocalMediaObject(file);
}
