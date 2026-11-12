import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { foldLensNamespace, handleProfileRoutes } from '#/proxy/handlers/profileRoutes.js';

function request(pathname: string) {
    return new NextRequest(`https://firefly.social${pathname}`);
}

const next = () => undefined;

describe('profile routes — .lens-suffixed handles', () => {
    test('redirects a bare .lens handle to the bare local name', () => {
        const response = handleProfileRoutes(request('/profile/lens/foo.lens'), next);

        expect(response?.status).toBe(302);
        expect(response?.headers.get('location')).toBe('https://firefly.social/profile/lens/foo');
    });

    test('preserves trailing segments when stripping the suffix', () => {
        const response = handleProfileRoutes(request('/profile/lens/foo.lens/feed'), next);

        expect(response?.status).toBe(302);
        expect(response?.headers.get('location')).toBe('https://firefly.social/profile/lens/foo/feed');
    });

    test('preserves the query string on the redirect', () => {
        const response = handleProfileRoutes(request('/profile/lens/foo.lens?ref=abc'), next);

        expect(response?.status).toBe(302);
        expect(response?.headers.get('location')).toBe('https://firefly.social/profile/lens/foo?ref=abc');
    });

    test('does not strip a suffix embedded mid-handle', () => {
        const response = handleProfileRoutes(request('/profile/lens/foo.lens.test'), next);

        expect(response?.status).toBe(200);
        expect(response?.headers.get('x-middleware-rewrite')).toBe(
            'https://firefly.social/profile/lens/foo.lens.test/feed?_internal=true',
        );
    });

    test('leaves bare local names on the normal rewrite path', () => {
        const response = handleProfileRoutes(request('/profile/lens/foo'), next);

        expect(response?.status).toBe(200);
        expect(response?.headers.get('x-middleware-rewrite')).toBe(
            'https://firefly.social/profile/lens/foo/feed?_internal=true',
        );
    });

    test('does not strip .lens handles on other sources', () => {
        const response = handleProfileRoutes(request('/profile/twitter/foo.lens'), next);

        expect(response?.status).toBe(200);
        expect(response?.headers.get('x-middleware-rewrite')).toBe(
            'https://firefly.social/profile/x/foo.lens/feed?_internal=true',
        );
    });
});

describe('profile routes — Lens custom namespace', () => {
    const NAMESPACE = '0x472E74CC4b59D48Dc2798f390D4aB8e15F4fccCa';
    const query = `namespace=${NAMESPACE}`;

    test('folds the namespace into the route id on the feed rewrite', () => {
        const response = handleProfileRoutes(request(`/profile/lens/foo?${query}`), next);

        expect(response?.headers.get('x-middleware-rewrite')).toBe(
            `https://firefly.social/profile/lens/foo%3A${NAMESPACE}/feed?${query}&_internal=true`,
        );
    });

    test('folds the namespace on relation and other category routes', () => {
        expect(
            handleProfileRoutes(request(`/profile/lens/foo/followers?${query}`), next)?.headers.get(
                'x-middleware-rewrite',
            ),
        ).toBe(`https://firefly.social/profile/lens/foo%3A${NAMESPACE}/relation/followers?${query}`);
        expect(
            handleProfileRoutes(request(`/profile/lens/foo/replies?${query}`), next)?.headers.get(
                'x-middleware-rewrite',
            ),
        ).toBe(`https://firefly.social/profile/lens/foo:${NAMESPACE}/replies?${query}`);
    });

    test('keeps the public URL on the /feed redirect', () => {
        const response = handleProfileRoutes(request(`/profile/lens/foo/feed?${query}`), next);

        expect(response?.status).toBe(301);
        expect(response?.headers.get('location')).toBe(`https://firefly.social/profile/lens/foo?${query}`);
    });

    test('ignores the global, a malformed or a missing namespace', () => {
        for (const search of ['', '?namespace=bogus', '?namespace=0x1aA55B9042f08f45825dC4b651B64c9F98Af4615']) {
            expect(
                handleProfileRoutes(request(`/profile/lens/foo/replies${search}`), next)?.headers.get(
                    'x-middleware-rewrite',
                ) ?? null,
            ).toBeNull();
        }
    });

    test('folds a locale-prefixed path and leaves route ids and other sources alone', () => {
        const params = new URLSearchParams(query);
        expect(foldLensNamespace('/zh-Hans/profile/lens/foo/replies', params)).toBe(
            `/zh-Hans/profile/lens/foo:${NAMESPACE}/replies`,
        );
        expect(foldLensNamespace(`/profile/lens/foo:${NAMESPACE}`, params)).toBe(`/profile/lens/foo:${NAMESPACE}`);
        expect(foldLensNamespace('/profile/farcaster/foo', params)).toBe('/profile/farcaster/foo');
    });
});
