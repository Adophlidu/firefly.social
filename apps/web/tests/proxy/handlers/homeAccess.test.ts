import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handleHomeAccess } from '#/proxy/handlers/homeAccess.js';

function request(pathname: string, hint?: string, method = 'GET', headers: Record<string, string> = {}) {
    return new NextRequest(`https://firefly.social${pathname}`, {
        method,
        headers: hint === undefined ? headers : { ...headers, cookie: `firefly_session_hint=${hint}` },
    });
}

function location(response: ReturnType<typeof handleHomeAccess>) {
    return response?.headers.get('location');
}

describe('home access handler', () => {
    test.each([
        ['/following/posts', '/signup?next=%2Ffollowing%2Fposts'],
        ['/following/activities', '/signup?next=%2Ffollowing%2Factivities'],
        ['/notifications', '/signup?next=%2Fnotifications'],
        ['/messages', '/signup?next=%2Fmessages'],
        ['/messages/abc', '/signup?next=%2Fmessages%2Fabc'],
        ['/bookmarks/farcaster', '/signup?next=%2Fbookmarks%2Ffarcaster'],
    ])('redirects a signed-out document navigation to %s', (pathname, expected) => {
        const response = handleHomeAccess(request(pathname, '0'));

        expect(response?.status).toBe(307);
        expect(location(response)).toBe(`https://firefly.social${expected}`);
        expect(response?.headers.get('cache-control')).toBe('private, no-store');
    });

    test('keeps the locale prefix on /signup and strips it from next', () => {
        const response = handleHomeAccess(request('/zh-Hans/following/posts?source=lens', '0'));

        expect(location(response)).toBe(
            `https://firefly.social/zh-Hans/signup?next=${encodeURIComponent('/following/posts?source=lens')}`,
        );
    });

    test.each([undefined, '0', 'forged', ''])('treats hint %s as signed out', (hint) => {
        expect(handleHomeAccess(request('/notifications', hint))?.status).toBe(307);
    });

    test('lets a signed-in hint through', () => {
        expect(handleHomeAccess(request('/following/posts', '1'))).toBeUndefined();
        expect(handleHomeAccess(request('/zh-Hans/notifications', '1'))).toBeUndefined();
    });

    test.each(['/posts', '/en/posts', '/followingx', '/profile/foo', '/bookmarksy', '/'])(
        'does not gate the public route %s',
        (pathname) => {
            expect(handleHomeAccess(request(pathname, '0'))).toBeUndefined();
        },
    );

    test('does not gate non-GET requests', () => {
        expect(handleHomeAccess(request('/following/posts', '0', 'POST'))).toBeUndefined();
    });

    const routerRequestHeaders: Array<Record<string, string>> = [
        { rsc: '1' },
        { 'next-router-prefetch': '1' },
        { 'next-router-segment-prefetch': '/_tree' },
        { 'sec-fetch-dest': 'empty' },
    ];
    test.each(routerRequestHeaders)('never redirects a router/RSC request (%o) so its cache stays clean', (headers) => {
        expect(handleHomeAccess(request('/following/posts', '0', 'GET', headers))).toBeUndefined();
    });

    test('never redirects an RSC request marked only by the _rsc search param', () => {
        expect(handleHomeAccess(request('/following/posts?_rsc=abc123', '0'))).toBeUndefined();
    });

    test('still redirects a signed-out document navigation with sec-fetch-dest', () => {
        const response = handleHomeAccess(request('/following/posts', '0', 'GET', { 'sec-fetch-dest': 'document' }));
        expect(response?.status).toBe(307);
    });
});
