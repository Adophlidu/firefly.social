import { MediaSource } from '@dimensiondev/enums';
import { gifWorker } from '@dimensiondev/workers-client';
import { compact } from 'lodash-es';

import { getKlipyFileSlug, klipyProxyUrl } from '#/helpers/klipyGif.js';
import type { PickedGif } from '#/types/gif.js';

interface FetchKlipyGifsOptions {
    cursor?: string;
    q?: string;
    signal?: AbortSignal;
}

interface KlipyMediaFormat {
    url: string;
    /** [width, height] */
    dims: [number, number];
    duration: number;
    size: number;
}

export interface KlipyGif {
    id: string;
    title: string;
    content_description: string;
    url: string;
    media_formats: {
        gif: KlipyMediaFormat;
        tinygif: KlipyMediaFormat;
        preview?: KlipyMediaFormat;
        mp4?: KlipyMediaFormat;
        webm?: KlipyMediaFormat;
    };
}

/** The provider ranks results by region. Two-letter code, or omitted if unknown. */
function resolveLocale() {
    if (typeof navigator === 'undefined') return undefined;
    const region = navigator.language?.split('-')[1]?.toLowerCase();
    return region && /^[a-z]{2}$/.test(region) ? region : undefined;
}

export function formatKlipyGif(gif: KlipyGif): PickedGif | null {
    const { gif: original, tinygif, preview, mp4, webm } = gif.media_formats;
    if (!original || !tinygif) return null;

    const title = gif.content_description || gif.title;
    const still = preview ?? original;

    return {
        id: gif.id,
        title,
        source: MediaSource.Klipy,
        images: {
            original: {
                url: original.url,
                width: original.dims[0],
                height: original.dims[1],
                size: original.size?.toString(),
            },
            // A jpg still frame — uploaded as the Bluesky external embed thumb.
            preview: {
                url: still.url,
                width: still.dims[0],
                height: still.dims[1],
                size: still.size?.toString(),
            },
            // Grid thumbnail: proxied so browsing the picker never hits KLIPY directly.
            preview_gif: {
                url: klipyProxyUrl(tinygif.url),
                width: tinygif.dims[0],
                height: tinygif.dims[1],
                size: tinygif.size?.toString(),
            },
        },
        slugs: {
            mp4: getKlipyFileSlug(mp4?.url),
            webm: getKlipyFileSlug(webm?.url),
        },
    };
}

/**
 * Fetches GIFs through our own worker rather than calling the provider from the
 * browser: the upstream options stay server-side, the worker caches identical
 * pages across users, and swapping providers later touches only the worker.
 *
 * An empty keyword returns the featured/trending list rather than an empty search.
 */
export async function fetchKlipyGifs({ cursor, q, signal }: FetchKlipyGifsOptions): Promise<{
    data: PickedGif[];
    cursor: string;
}> {
    const query = { pos: cursor || undefined, locale: resolveLocale() };
    const init = { init: { signal } };

    const response = await (q
        ? gifWorker.gif.search.$get({ query: { ...query, q } }, init)
        : gifWorker.gif.featured.$get({ query }, init));

    if (!response.ok) throw new Error(`Failed to fetch GIFs (status ${response.status})`);

    const { results, next } = (await response.json()) as { results: KlipyGif[]; next: string };

    return {
        data: compact(results.map(formatKlipyGif)),
        cursor: next || '',
    };
}
