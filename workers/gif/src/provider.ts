import { FIVE_MINUTES, ONE_HOUR, ONE_MINUTE } from '@dimensiondev/workers-shared/constants/duration.js';

/**
 * The GIF provider the worker talks to. Everything provider-specific lives here
 * so swapping in a direct KLIPY integration (once we hold a production key) is a
 * change to this file alone — the route, the response shape and the web client
 * all stay as they are.
 */
const GIF_SERVICE = 'https://gifs.bsky.app';

export const GIF_ENDPOINTS = {
    featured: `${GIF_SERVICE}/klipy/v2/featured`,
    search: `${GIF_SERVICE}/klipy/v2/search`,
} as const;

/** PG-13 equivalent. Kept server-side so the client cannot loosen it. */
const CONTENT_FILTER = 'low';

/** Divisible by both 2 and 3, so every grid column count fills evenly. */
const PAGE_SIZE = '30';

/**
 * Trending is time-of-day sensitive, so it gets a short TTL; a search for a
 * given term is stable enough to hold for an hour. Caching is the point of this
 * proxy: it collapses every user's identical first page into one upstream call.
 */
export const GIF_CACHE_TTL = {
    featured: FIVE_MINUTES,
    search: ONE_HOUR,
} as const;

export const GIF_STALE_TTL = ONE_MINUTE;

export function buildUpstreamUrl(endpoint: string, params: { q?: string; pos?: string; locale?: string }) {
    const url = new URL(endpoint);
    url.searchParams.set('limit', PAGE_SIZE);
    url.searchParams.set('contentfilter', CONTENT_FILTER);

    // Only forward the parameters we understand, so a crafted client query
    // cannot reach upstream with arbitrary options attached.
    if (params.q) url.searchParams.set('q', params.q);
    if (params.pos) url.searchParams.set('pos', params.pos);
    if (params.locale) url.searchParams.set('locale', params.locale);

    return url.href;
}
