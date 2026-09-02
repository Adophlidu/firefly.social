import { describe, expect, it } from 'vitest';

import { buildGiphyRequest, buildUpstreamUrl, GIF_ENDPOINTS, GIPHY_CACHE_TTL } from '#/provider.js';

function paramsOf(href: string) {
    return Object.fromEntries(new URL(href).searchParams);
}

function pathOf(href: string) {
    return new URL(href).pathname;
}

describe('buildUpstreamUrl', () => {
    it('applies the page size and content filter server-side', () => {
        expect(paramsOf(buildUpstreamUrl(GIF_ENDPOINTS.featured, {}))).toEqual({
            limit: '30',
            contentfilter: 'low',
        });
    });

    it('forwards the search term, cursor and locale', () => {
        expect(paramsOf(buildUpstreamUrl(GIF_ENDPOINTS.search, { q: 'cat', pos: 'Mg==', locale: 'us' }))).toEqual({
            limit: '30',
            contentfilter: 'low',
            q: 'cat',
            pos: 'Mg==',
            locale: 'us',
        });
    });

    it('drops parameters we do not understand, so a client cannot reshape the upstream call', () => {
        const params = paramsOf(
            buildUpstreamUrl(GIF_ENDPOINTS.search, {
                q: 'cat',
                // @ts-expect-error deliberately passing a key outside the accepted shape
                contentfilter: 'off',
                limit: '500',
            }),
        );

        expect(params.contentfilter).toBe('low');
        expect(params.limit).toBe('30');
    });

    it('omits empty optional parameters rather than sending blanks', () => {
        expect(paramsOf(buildUpstreamUrl(GIF_ENDPOINTS.featured, { pos: '', locale: undefined }))).toEqual({
            limit: '30',
            contentfilter: 'low',
        });
    });
});

describe('buildGiphyRequest', () => {
    const API_KEY = 'test-key';

    it('defaults to the trending GIF listing, G-rated and page-sized server-side', () => {
        const { url, ttl } = buildGiphyRequest({}, API_KEY);

        expect(pathOf(url)).toBe('/v1/gifs/trending');
        expect(paramsOf(url)).toEqual({
            api_key: API_KEY,
            limit: '24',
            offset: '0',
            rating: 'g',
            lang: 'en',
        });
        expect(ttl).toBe(GIPHY_CACHE_TTL.trending);
    });

    it('switches to the search endpoint once a keyword is given', () => {
        const { url, ttl } = buildGiphyRequest({ q: 'cat', offset: '48', limit: '30' }, API_KEY);

        expect(pathOf(url)).toBe('/v1/gifs/search');
        expect(paramsOf(url)).toEqual({
            api_key: API_KEY,
            q: 'cat',
            limit: '30',
            offset: '48',
            rating: 'g',
            lang: 'en',
        });
        expect(ttl).toBe(GIPHY_CACHE_TTL.search);
    });

    it('routes each content type to its own upstream endpoint', () => {
        expect(pathOf(buildGiphyRequest({ type: 'stickers' }, API_KEY).url)).toBe('/v1/stickers/trending');
        expect(pathOf(buildGiphyRequest({ type: 'stickers', q: 'cat' }, API_KEY).url)).toBe('/v1/stickers/search');
        expect(pathOf(buildGiphyRequest({ type: 'text' }, API_KEY).url)).toBe('/v1/text/trending');
        expect(pathOf(buildGiphyRequest({ type: 'text', q: 'cat' }, API_KEY).url)).toBe('/v1/text/search');
    });

    it('excludes machine-rendered results when searching animated text', () => {
        expect(paramsOf(buildGiphyRequest({ type: 'text', q: 'cat' }, API_KEY).url).excludeDynamicResults).toBe('true');
        expect(
            paramsOf(buildGiphyRequest({ type: 'gifs', q: 'cat' }, API_KEY).url).excludeDynamicResults,
        ).toBeUndefined();
    });

    it('serves emoji from the v2 catalogue and ignores a keyword it cannot search', () => {
        const { url, ttl } = buildGiphyRequest({ type: 'emoji', q: 'cat', offset: '24' }, API_KEY);

        expect(pathOf(url)).toBe('/v2/emoji');
        // No rating, no lang, no q: the endpoint accepts paging and nothing else.
        expect(paramsOf(url)).toEqual({
            api_key: API_KEY,
            limit: '24',
            offset: '24',
        });
        // A catalogue that changes a few times a year is held far longer than trending.
        expect(ttl).toBe(GIPHY_CACHE_TTL.emoji);
        expect(GIPHY_CACHE_TTL.emoji).toBeGreaterThanOrEqual(GIPHY_CACHE_TTL.search);
    });

    it('truncates an over-long term rather than letting the provider reject it', () => {
        const term = 'cat'.repeat(200);
        const { url } = buildGiphyRequest({ q: term }, API_KEY);

        expect(paramsOf(url).q).toBe(term.slice(0, 100));
        expect(pathOf(url)).toBe('/v1/gifs/search');
    });

    it('trims before truncating, so leading whitespace does not eat the term', () => {
        expect(paramsOf(buildGiphyRequest({ q: `   ${'a'.repeat(120)}   ` }, API_KEY).url).q).toBe('a'.repeat(100));
    });

    it('clamps the page size and offset to what the provider accepts', () => {
        expect(paramsOf(buildGiphyRequest({ limit: '99', offset: '9999' }, API_KEY).url)).toMatchObject({
            limit: '50',
            offset: '4999',
        });
        expect(paramsOf(buildGiphyRequest({ limit: '0', offset: 'not-a-number' }, API_KEY).url)).toMatchObject({
            limit: '1',
            offset: '0',
        });
    });

    it('drops parameters we do not understand, so a client cannot reshape the upstream call', () => {
        const params = paramsOf(
            buildGiphyRequest(
                {
                    q: 'cat',
                    // @ts-expect-error deliberately passing keys outside the accepted shape
                    rating: 'r',
                    api_key: 'stolen-key',
                },
                API_KEY,
            ).url,
        );

        expect(params.rating).toBe('g');
        expect(params.api_key).toBe(API_KEY);
    });

    it('treats a blank keyword as no keyword rather than an empty search', () => {
        const { url, ttl } = buildGiphyRequest({ q: '   ' }, API_KEY);

        expect(pathOf(url)).toBe('/v1/gifs/trending');
        expect(paramsOf(url).q).toBeUndefined();
        expect(ttl).toBe(GIPHY_CACHE_TTL.trending);
    });
});
