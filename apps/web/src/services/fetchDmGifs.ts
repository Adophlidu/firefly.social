import { compact } from 'lodash-es';

import { fetchGiphyPage, type GiphyPage, type GiphyResult, toPositiveNumber } from '#/services/fetchGiphyGifs.js';

export interface DmGif {
    id: string;
    url: string;
    preview: string;
    width: number;
    height: number;
}

interface FetchDmGifsOptions {
    offset?: number;
    signal?: AbortSignal;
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
 * One page of GIFs for the DM picker. DM sends the GIF as a plain url, so it
 * picks lighter renditions than the composer does.
 */
export async function fetchDmGifs(
    query: string,
    { offset, signal }: FetchDmGifsOptions = {},
): Promise<GiphyPage<DmGif>> {
    const page = await fetchGiphyPage({ q: query, offset, signal });

    return { data: compact(page.data.map(formatDmGif)), nextOffset: page.nextOffset };
}
