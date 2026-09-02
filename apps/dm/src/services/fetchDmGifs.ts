import { gifWorker } from '@dimensiondev/workers-client';
import { compact } from 'lodash-es';

/**
 * GIFs for the DM picker, fetched through Firefly's own GIF worker rather than GIPHY directly, so
 * the API key stays a worker secret and identical pages are cached across users.
 *
 * A trimmed copy of apps/web's `services/fetchGiphyGifs.ts` + `fetchDmGifs.ts`: DM only ever needs
 * the default GIF tab and sends the GIF as a plain URL, so it picks lighter renditions and skips
 * the composer's four content types and `PickedGif` mapping entirely.
 */

/**
 * Mirrors the worker's GIPHY_MAX_OFFSET: it clamps anything beyond this, so asking for a later page
 * would replay the last one, and its query schema rejects a five-digit offset outright.
 */
const GIPHY_MAX_OFFSET = 4999;

/** Mirrors the worker's GIPHY_MAX_TERM_LENGTH; a longer term is rejected by its schema. */
const GIPHY_MAX_TERM_LENGTH = 100;

interface GiphyImage {
    url?: string;
    webp?: string;
    width?: string;
    height?: string;
}

export interface GiphyResult {
    id?: string;
    images?: {
        original?: GiphyImage;
        fixed_width?: GiphyImage;
        downsized?: GiphyImage;
    };
}

export interface DmGif {
    id: string;
    url: string;
    preview: string;
    width: number;
    height: number;
}

export interface DmGifPage {
    data: DmGif[];
    /** Offset of the next page, or null once the listing is exhausted. */
    nextOffset: number | null;
}

interface FetchDmGifsOptions {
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
 * GIPHY answers with the total it can serve, so the picker stops asking instead of paging into
 * empty responses forever, and it stops at the deepest offset the worker accepts rather than
 * looping on the clamped last page.
 */
export function resolveGiphyNextOffset(offset: number, count: number, totalCount: number | undefined) {
    if (!count) return null;
    const nextOffset = offset + count;
    if (nextOffset > GIPHY_MAX_OFFSET) return null;
    if (totalCount !== undefined && nextOffset >= totalCount) return null;
    return nextOffset;
}

export function formatDmGif(result: GiphyResult): DmGif | null {
    const images = result.images;
    if (!result.id || !images) return null;

    const url = images.downsized?.url ?? images.original?.webp ?? images.original?.url;
    const preview = images.fixed_width?.webp ?? images.fixed_width?.url ?? url;
    if (!url || !preview) return null;

    const dimensions = images.fixed_width ?? images.downsized ?? images.original;
    return {
        id: result.id,
        url,
        preview,
        width: toPositiveNumber(dimensions?.width, 200),
        height: toPositiveNumber(dimensions?.height, 200),
    };
}

/**
 * One page of GIFs for the DM picker. An empty keyword returns the trending list rather than an
 * empty search; a pasted essay is truncated to the length the worker accepts.
 */
export async function fetchDmGifs(query: string, { offset = 0, signal }: FetchDmGifsOptions = {}): Promise<DmGifPage> {
    const term = query.trim().slice(0, GIPHY_MAX_TERM_LENGTH);
    const response = await gifWorker.gif.giphy.$get(
        {
            query: {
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
        data: compact(results.map(formatDmGif)),
        nextOffset: resolveGiphyNextOffset(offset, pagination?.count ?? results.length, pagination?.total_count),
    };
}
