import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { handleHomeAccess } from '#/proxy/handlers/homeAccess.js';

function request(pathname: string, hint?: string, method = 'GET') {
    return new NextRequest(`https://firefly.social${pathname}`, {
        method,
        headers: hint === undefined ? undefined : { cookie: `firefly_session_hint=${hint}` },
    });
}

describe('home access handler', () => {
    test.each(['/following/posts', '/zh-Hans/following/posts'])(
        'redirects a signed-out hint for %s',
        (pathname) => {
            const response = handleHomeAccess(request(`${pathname}?source=lens`, '0'));
            const locale = pathname.startsWith('/en/') ? '/en' : pathname.startsWith('/zh-Hans/') ? '/zh-Hans' : '';

            expect(response?.status).toBe(307);
            expect(response?.headers.get('location')).toBe(`https://firefly.social${locale}/signup`);
        },
    );

    test.each(['/posts', '/en/posts'])('keeps the public discover feed %s browsable while signed out', (pathname) => {
        expect(handleHomeAccess(request(`${pathname}?source=lens`, '0'))).toBeUndefined();
    });

    test.each([undefined, '1', 'forged', ''])('lets the client recover hint %s', (hint) => {
        expect(handleHomeAccess(request('/following/posts', hint))).toBeUndefined();
    });

    test('does not gate unrelated routes or non-GET requests', () => {
        expect(handleHomeAccess(request('/following/activities', '0'))).toBeUndefined();
        expect(handleHomeAccess(request('/following/posts', '0', 'POST'))).toBeUndefined();
    });
});
