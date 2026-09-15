import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handleHomeAccess } from '#/proxy/handlers/homeAccess.js';

function request(pathname: string, hint?: string, method = 'GET', headers: Record<string, string> = {}) {
    return new NextRequest(`https://firefly.social${pathname}`, {
        method,
        headers: hint === undefined ? headers : { ...headers, cookie: `firefly_session_hint=${hint}` },
    });
}

describe('home access handler', () => {
    test.each(['/following/posts', '/zh-Hans/following/posts', '/posts', '/en/posts'])(
        'does not redirect signed-out navigations for %s',
        (pathname) => {
            expect(handleHomeAccess(request(`${pathname}?source=lens`, '0'))).toBeUndefined();
        },
    );

    test.each([undefined, '1', 'forged', ''])('lets the client recover hint %s', (hint) => {
        expect(handleHomeAccess(request('/following/posts', hint))).toBeUndefined();
    });

    test('does not gate unrelated routes or non-GET requests', () => {
        expect(handleHomeAccess(request('/following/activities', '0'))).toBeUndefined();
        expect(handleHomeAccess(request('/following/posts', '0', 'POST'))).toBeUndefined();
    });

    const routerRequestHeaders: Array<Record<string, string>> = [
        { rsc: '1' },
        { 'next-router-prefetch': '1' },
        { 'next-router-segment-prefetch': '/_tree' },
        { 'sec-fetch-dest': 'empty' },
        { 'sec-fetch-dest': 'document' },
    ];
    test.each(routerRequestHeaders)('never redirects any request shape (%o)', (headers) => {
        expect(handleHomeAccess(request('/following/posts', '0', 'GET', headers))).toBeUndefined();
    });
});
