import { parseUrl } from '@dimensiondev/utils/parseUrl';

import { KLIPY_CDN_HOSTNAME, KLIPY_PROXY_HOSTNAME } from '#/constants/gif.js';
import type { KlipyPlayerSlugs } from '#/types/gif.js';

/** Routes a KLIPY CDN url through Bluesky's proxy so viewer IPs never reach KLIPY. */
export function klipyProxyUrl(url: string) {
    const parsedURL = parseUrl(url);
    if (!parsedURL || parsedURL.hostname !== KLIPY_CDN_HOSTNAME) return url;
    parsedURL.hostname = KLIPY_PROXY_HOSTNAME;
    return parsedURL.href;
}

/**
 * KLIPY names every format with a different file slug, unlike Tenor which encodes
 * the format in the url id. The slug is the only way back to the video variants.
 */
export function getKlipyFileSlug(url: string | undefined) {
    const filename = url?.split('/').pop();
    if (!filename) return undefined;
    const dotIndex = filename.lastIndexOf('.');
    return dotIndex > 0 ? filename.slice(0, dotIndex) : undefined;
}

interface BuildGifEmbedUriOptions {
    width?: number;
    height?: number;
    slugs?: KlipyPlayerSlugs;
}

/**
 * Builds the `app.bsky.embed.external` uri for a GIF in the same format as the
 * official Bluesky app's resolveGif: dimensions plus, for KLIPY, the video
 * format slugs that the render side needs to rebuild playable urls.
 */
export function buildGifEmbedUri(url: string, { width, height, slugs }: BuildGifEmbedUriOptions) {
    const parsedURL = parseUrl(url);
    if (!parsedURL) return url;

    if (height !== undefined) parsedURL.searchParams.set('hh', String(height));
    if (width !== undefined) parsedURL.searchParams.set('ww', String(width));

    if (parsedURL.hostname === KLIPY_CDN_HOSTNAME) {
        if (slugs?.mp4) parsedURL.searchParams.set('mp4', slugs.mp4);
        if (slugs?.webm) parsedURL.searchParams.set('webm', slugs.webm);
    }

    return parsedURL.href;
}

export interface ParsedKlipyGif {
    /** Proxied video url, mp4 preferred for the widest browser codec support. */
    uri: string;
    width: number;
    height: number;
}

/**
 * Reverses `buildGifEmbedUri` for a KLIPY embed: strips the metadata params,
 * swaps in Bluesky's proxy host and points the last path segment at a video
 * variant. Returns null when the uri is not a playable KLIPY GIF.
 */
export function parseKlipyGifUri(uri: string): ParsedKlipyGif | null {
    const parsedURL = parseUrl(uri);
    if (!parsedURL) return null;
    if (parsedURL.hostname !== KLIPY_CDN_HOSTNAME) return null;
    if (!parsedURL.pathname.startsWith('/ii/')) return null;

    const width = Number(parsedURL.searchParams.get('ww'));
    const height = Number(parsedURL.searchParams.get('hh'));
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return null;

    const mp4Slug = parsedURL.searchParams.get('mp4');
    const webmSlug = parsedURL.searchParams.get('webm');
    const slug = mp4Slug || webmSlug;
    if (!slug) return null;

    const playerURL = new URL(parsedURL.href);
    playerURL.hostname = KLIPY_PROXY_HOSTNAME;
    playerURL.search = '';

    const segments = playerURL.pathname.split('/');
    segments[segments.length - 1] = `${slug}.${mp4Slug ? 'mp4' : 'webm'}`;
    playerURL.pathname = segments.join('/');

    return { uri: playerURL.href, width, height };
}
