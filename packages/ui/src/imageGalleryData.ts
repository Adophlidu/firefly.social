/**
 * Parser for `@firefly/image-gallery`. The payload carries the image URLs, copied
 * by the model from `image_search`; re-validate everything, never trust it.
 */

export interface ImageGalleryItem {
    url: string;
    alt: string;
    source?: string;
}

export interface ImageGalleryData {
    images: ImageGalleryItem[];
    title?: string;
}

const MAX_IMAGES = 8;
const MAX_URL = 2048;
const MAX_ALT = 120;
const MAX_TITLE = 80;

function isPlainObject(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toText(value: unknown, max: number): string | undefined {
    if (typeof value !== 'string') return undefined;
    const text = value.trim();
    if (!text) return undefined;
    return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}

/** https only: the card never loads `http:`, `data:` or `javascript:` sources. */
function toHttpsUrl(value: unknown): string | undefined {
    if (typeof value !== 'string' || value.length > MAX_URL) return undefined;
    try {
        return new URL(value).protocol === 'https:' ? value : undefined;
    } catch {
        return undefined;
    }
}

export function parseImageGalleryPayload(payload: Record<string, unknown>): ImageGalleryData | null {
    if (!Array.isArray(payload.images)) return null;
    const images: ImageGalleryItem[] = [];
    const seen = new Set<string>();
    for (const item of payload.images) {
        if (images.length >= MAX_IMAGES) break;
        if (!isPlainObject(item)) continue;
        const url = toHttpsUrl(item.url);
        const alt = toText(item.alt, MAX_ALT);
        if (!url || !alt || seen.has(url)) continue;
        seen.add(url);
        images.push({ url, alt, source: toHttpsUrl(item.source) });
    }
    if (!images.length) return null;
    return { images, title: toText(payload.title, MAX_TITLE) };
}
