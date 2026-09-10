import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handleProfileRoutes } from '#/proxy/handlers/profileRoutes.js';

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
