import { describe, expect, it } from 'vitest';

import { buildUpstreamUrl, GIF_ENDPOINTS } from '#/provider.js';

function paramsOf(href: string) {
    return Object.fromEntries(new URL(href).searchParams);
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
