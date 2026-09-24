import { NextRequest } from 'next/server.js';
import { describe, expect, test } from 'vitest';

import { POST } from '#/app/api/settings/theme/route.js';

function invoke(rootClass: string) {
    const url = new URL('https://firefly.social/api/settings/theme');
    url.searchParams.set('root_class', rootClass);
    return POST(new NextRequest(url, { method: 'POST' }));
}

describe('POST /api/settings/theme', () => {
    test.each(['dark', 'light'])('sets the root class cookie for %s with explicit attributes', async (rootClass) => {
        const response = await invoke(rootClass);

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({ success: true, data: null });

        const lines = response.headers.getSetCookie();
        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatch(new RegExp(`^firefly_root_class=${rootClass}(;|$)`));
        expect(lines[0]).toMatch(/; Path=\/(;|$)/);
        expect(lines[0]).toMatch(/; Max-Age=315360000(;|$)/);
        expect(lines[0]).toMatch(/; Secure(;|$)/);
        expect(lines[0]).toMatch(/; SameSite=lax(;|$)/i);
    });

    test.each(['system', 'dark; Domain=evil.example', 'dark%3B%20HttpOnly', ''])(
        'rejects %j without setting a cookie',
        async (rootClass) => {
            const response = await invoke(rootClass);

            expect(response.status).toBe(400);
            expect(response.headers.getSetCookie()).toHaveLength(0);
        },
    );
});
