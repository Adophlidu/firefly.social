import { MediaSource } from '@dimensiondev/enums';
import { gifWorker } from '@dimensiondev/workers-client';
import { compact } from 'lodash-es';

import type { PickedGif } from '#/types/gif.js';

/** The four tabs the composer offers, matching GIPHY's own content types. */
export type GiphyContentType = 'gifs' | 'stickers' | 'text' | 'emoji';

/**
 * Mirrors the worker's GIPHY_MAX_OFFSET: it clamps anything beyond this, so
 * asking for a later page would replay the last one, and its query schema
 * rejects a five-digit offset outright.
 */
const GIPHY_MAX_OFFSET = 4999;

/** Mirrors the worker's GIPHY_MAX_TERM_LENGTH; a longer term is rejected by its schema. */
const GIPHY_MAX_TERM_LENGTH = 100;

export interface GiphyImage {
    url?: string;
    webp?: string;
    width?: string;
    height?: string;
    size?: string;
}

export interface GiphyResult {
    id?: string;
    title?: string;
    images?: {
        original?: GiphyImage;
        fixed_width?: GiphyImage;
        preview_gif?: GiphyImage;
        downsized?: GiphyImage;
    };
}

export interface GiphyPage<T> {
    data: T[];
    /** Offset of the next page, or null once the listing is exhausted. */
    nextOffset: number | null;
}

interface FetchGiphyPageOptions {
    type?: GiphyContentType;
    q?: string;
    offset?: number;
    signal?: AbortSignal;
}

export function toPositiveNumber(value: string | undefined, fallback: number) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : fallback;
}

/**
 * Resolves the offset of the next page, or null when there is nothing left.
 *
 * GIPHY answers with the total it can serve, so the picker stops asking instead
 * of paging into empty responses forever, and it stops at the deepest offset
 * the worker accepts rather than looping on the clamped last page.
 */
export function resolveGiphyNextOffset(offset: number, count: number, totalCount: number | undefined) {
    if (!count) return null;
    const nextOffset = offset + count;
    if (nextOffset > GIPHY_MAX_OFFSET) return null;
    if (totalCount !== undefined && nextOffset >= totalCount) return null;
    return nextOffset;
}

/**
 * Fetches one page of raw GIPHY results through our own worker rather than
 * calling GIPHY from the browser: the API key stays a worker secret and the
 * worker caches identical pages across users.
 *
 * An empty keyword returns the trending list rather than an empty search. A
 * pasted essay is truncated to the length the worker accepts instead of failing
 * the request. The emoji catalogue has no search endpoint, so `q` is ignored there.
 */
export async function fetchGiphyPage({
    type,
    q,
    offset = 0,
    signal,
}: FetchGiphyPageOptions): Promise<GiphyPage<GiphyResult>> {
    const term = q?.trim().slice(0, GIPHY_MAX_TERM_LENGTH);
    const response = await gifWorker.gif.giphy.$get(
        {
            query: {
                type,
                q: term || undefined,
                offset: offset ? String(offset) : undefined,
            },
        },
        { init: { signal } },
    );

    if (!response.ok) throw new Error(`Failed to fetch GIFs (status ${response.status})`);

    const { data, pagination } = (await response.json()) as {
        data?: GiphyResult[];
        pagination?: { total_count?: number; count?: number };
    };

    const results = data ?? [];

    return {
        data: results,
        nextOffset: resolveGiphyNextOffset(offset, pagination?.count ?? results.length, pagination?.total_count),
    };
}

export function formatGiphyGif(result: GiphyResult): PickedGif | null {
    const images = result.images;
    const original = images?.original;
    if (!result.id || !images || !original?.url) return null;

    // The grid cell wants the cheapest animated rendition; the post itself needs
    // the full-size original, which is also what the size limit is checked against.
    const thumbnail = images.fixed_width ?? images.preview_gif ?? images.downsized ?? original;

    return {
        id: result.id,
        title: result.title ?? '',
        source: MediaSource.Giphy,
        images: {
            original: {
                url: original.url,
                width: toPositiveNumber(original.width, 0),
                height: toPositiveNumber(original.height, 0),
                size: original.size,
            },
            preview_gif: {
                url: thumbnail.webp ?? thumbnail.url ?? original.url,
                width: toPositiveNumber(thumbnail.width, 0),
                height: toPositiveNumber(thumbnail.height, 0),
                size: thumbnail.size,
            },
        },
    };
}

/** One page of GIFs for the composer's picker. */
export async function fetchGiphyGifs(options: FetchGiphyPageOptions): Promise<GiphyPage<PickedGif>> {
    const page = await fetchGiphyPage(options);

    return { data: compact(page.data.map(formatGiphyGif)), nextOffset: page.nextOffset };
}
