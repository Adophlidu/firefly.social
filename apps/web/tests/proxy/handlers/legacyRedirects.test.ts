import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handleLegacyRedirects } from '#/proxy/handlers/legacyRedirects.js';

function request(pathname: string, { hint, method = 'GET' }: { hint?: string; method?: string } = {}) {
    return new NextRequest(`https://firefly.social${pathname}`, {
        method,
        headers: hint === undefined ? undefined : { cookie: `firefly_session_hint=${hint}` },
    });
}

const next = () => undefined;

describe('legacy redirects — root path', () => {
    test('signed-in hint sends / to the personalized Following feed', () => {
        const response = handleLegacyRedirects(request('/', { hint: '1' }), next);

        expect(response?.status).toBe(307);
        expect(response?.headers.get('location')).toBe('https://firefly.social/following/posts');
    });

    test.each([undefined, '0', 'forged', ''])('hint %s sends / to the public Discover feed', (hint) => {
        const response = handleLegacyRedirects(request('/', { hint }), next);

        expect(response?.status).toBe(307);
        expect(response?.headers.get('location')).toBe('https://firefly.social/posts');
    });

    test('preserves the query string on the root redirect', () => {
        const response = handleLegacyRedirects(request('/?ref=abc', { hint: '1' }), next);

        expect(response?.headers.get('location')).toBe('https://firefly.social/following/posts?ref=abc');
    });

    test('only rewrites the root for GET', () => {
        expect(handleLegacyRedirects(request('/', { method: 'POST' }), next)).toBeUndefined();
    });
});

describe('legacy redirects — prediction category tab', () => {
    test('moves ?tab=props into the path and keeps other params', () => {
        const response = handleLegacyRedirects(request('/predictions/category/esports/lol?tab=props&ref=abc'), next);

        expect(response?.status).toBe(301);
        expect(response?.headers.get('location')).toBe(
            'https://firefly.social/predictions/category/esports/lol/props?ref=abc',
        );
    });

    test('drops ?tab=games, the bare URL', () => {
        const response = handleLegacyRedirects(request('/predictions/category/sports/nba?tab=games'), next);

        expect(response?.headers.get('location')).toBe('https://firefly.social/predictions/category/sports/nba');
    });

    test('the query tab wins over a path tab', () => {
        const response = handleLegacyRedirects(request('/predictions/category/esports/lol/props?tab=bracket'), next);

        expect(response?.headers.get('location')).toBe(
            'https://firefly.social/predictions/category/esports/lol/bracket',
        );
    });

    test('leaves category URLs without ?tab alone', () => {
        expect(handleLegacyRedirects(request('/predictions/category/esports/lol/props'), next)).toBeUndefined();
    });
});
