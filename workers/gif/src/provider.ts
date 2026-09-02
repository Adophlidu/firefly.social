import { FIVE_MINUTES, ONE_DAY, ONE_HOUR, ONE_MINUTE } from '@dimensiondev/workers-shared/constants/duration.js';

/**
 * The GIF providers the worker talks to. Everything provider-specific lives here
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

// ────────────────────────────────────────────────────────────────────────────
// GIPHY
//
// A second, independent provider: the composer's picker offers GIFs, stickers,
// animated text and emoji, none of which KLIPY serves. It is proxied for the
// same two reasons as the KLIPY endpoints above — the API key stays a worker
// secret (`wrangler secret put GIPHY_API_KEY`) instead of shipping to every
// browser, and identical first pages collapse into one upstream call.
// ────────────────────────────────────────────────────────────────────────────

const GIPHY_SERVICE = 'https://api.giphy.com';

/** The four tabs the picker offers, matching GIPHY's own content types. */
export const GIPHY_CONTENT_TYPES = ['gifs', 'stickers', 'text', 'emoji'] as const;

export type GiphyContentType = (typeof GIPHY_CONTENT_TYPES)[number];

/** G-rated only. Kept server-side so the client cannot loosen it. */
const GIPHY_RATING = 'g';

const GIPHY_LANG = 'en';

const GIPHY_DEFAULT_LIMIT = 24;

/** GIPHY rejects a page larger than this. */
const GIPHY_MAX_LIMIT = 50;

/** GIPHY rejects an offset beyond this on its paginated endpoints. */
const GIPHY_MAX_OFFSET = 4999;

/**
 * GIPHY rejects a longer search term. A pasted essay is truncated rather than
 * refused: the picker should still return something for the words it can use.
 */
const GIPHY_MAX_TERM_LENGTH = 100;

/**
 * Same reasoning as GIF_CACHE_TTL: trending moves, a given search term does not.
 * Emoji is a fixed catalogue that changes a handful of times a year, so it is
 * held far longer than either.
 */
export const GIPHY_CACHE_TTL = {
    trending: FIVE_MINUTES,
    search: ONE_HOUR,
    emoji: ONE_DAY,
} as const;

export interface GiphyParams {
    type?: GiphyContentType;
    q?: string;
    /** GIPHY is offset-paginated; the client passes back the count it already holds. */
    offset?: string;
    limit?: string;
}

function toBoundedInteger(value: string | undefined, fallback: number, min: number, max: number) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(Math.max(Math.trunc(parsed), min), max);
}

function resolveGiphyEndpoint(type: GiphyContentType, isSearch: boolean) {
    // Emoji is a fixed catalogue served by a v2 endpoint of its own, with no
    // trending/search split and no rating or language to speak of.
    if (type === 'emoji') return `${GIPHY_SERVICE}/v2/emoji`;
    return `${GIPHY_SERVICE}/v1/${type}/${isSearch ? 'search' : 'trending'}`;
}

function resolveGiphyCacheTtl(type: GiphyContentType, isSearch: boolean) {
    if (type === 'emoji') return GIPHY_CACHE_TTL.emoji;
    return isSearch ? GIPHY_CACHE_TTL.search : GIPHY_CACHE_TTL.trending;
}

/**
 * Builds one upstream GIPHY call plus the TTL it should be cached for.
 *
 * An absent keyword means the trending/default listing rather than an empty
 * search. Emoji has no search endpoint — GIPHY only serves the default
 * variations catalogue — so a keyword is ignored there instead of returning
 * nothing for a tab whose UI carries no search box.
 */
export function buildGiphyRequest(params: GiphyParams, apiKey: string) {
    const type = params.type ?? 'gifs';
    const term = params.q?.trim().slice(0, GIPHY_MAX_TERM_LENGTH);
    const isSearch = !!term && type !== 'emoji';

    const url = new URL(resolveGiphyEndpoint(type, isSearch));

    // Only the parameters we understand are forwarded, so a crafted client query
    // cannot reach upstream with arbitrary options attached.
    url.searchParams.set('api_key', apiKey);
    url.searchParams.set('limit', `${toBoundedInteger(params.limit, GIPHY_DEFAULT_LIMIT, 1, GIPHY_MAX_LIMIT)}`);
    url.searchParams.set('offset', `${toBoundedInteger(params.offset, 0, 0, GIPHY_MAX_OFFSET)}`);

    if (type !== 'emoji') {
        url.searchParams.set('rating', GIPHY_RATING);
        url.searchParams.set('lang', GIPHY_LANG);
    }

    if (isSearch && term) {
        url.searchParams.set('q', term);
        // Animated text otherwise pads the page with machine renders of the
        // keyword itself; the tab is only useful with the curated results.
        if (type === 'text') url.searchParams.set('excludeDynamicResults', 'true');
    }

    return { url: url.href, ttl: resolveGiphyCacheTtl(type, isSearch) };
}
