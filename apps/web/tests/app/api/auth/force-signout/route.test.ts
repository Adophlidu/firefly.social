import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const { cookies } = vi.hoisted(() => ({ cookies: vi.fn() }));

vi.mock('next/headers.js', () => ({ cookies }));

import { POST } from '#/app/api/auth/force-signout/route.js';

function mockJar(names: string[]) {
    cookies.mockResolvedValue({
        getAll: () => names.map((name) => ({ name, value: 'x' })),
    });
}

function invoke() {
    return POST(new NextRequest('https://firefly.social/api/auth/force-signout', { method: 'POST' }));
}

describe('POST /api/auth/force-signout', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    test('expires every NextAuth and twitter auth cookie, incl. secure prefixes and chunks', async () => {
        mockJar([
            '__Secure-next-auth.session-token.0',
            '__Secure-next-auth.session-token.1',
            '__Host-next-auth.csrf-token',
            '__Secure-next-auth.callback-url',
            'twitterToken',
        ]);

        const response = await invoke();
        const lines = response.headers.getSetCookie();

        expect(lines).toHaveLength(5);
        for (const line of lines) {
            expect(line).toMatch(/; Max-Age=0(;|$)/);
            expect(line).toMatch(/; Secure(;|$)/);
            expect(line).toMatch(/; HttpOnly(;|$)/);
            expect(line).toMatch(/; Path=\/(;|$)/);
        }
        expect(lines.some((line) => line.startsWith('__Secure-next-auth.session-token.0='))).toBe(true);
        expect(lines.some((line) => line.startsWith('twitterToken='))).toBe(true);
        await expect(response.json()).resolves.toEqual({ success: true, data: null });
    });

    test('leaves unrelated cookies untouched', async () => {
        mockJar(['theme', 'locale', 'next-auth.session-token', 'firefly-analytics']);

        const lines = (await invoke()).headers.getSetCookie();

        expect(lines).toHaveLength(1);
        expect(lines[0].startsWith('next-auth.session-token=')).toBe(true);
    });

    test('emits no Set-Cookie when there is nothing to clear', async () => {
        mockJar(['theme']);

        expect((await invoke()).headers.getSetCookie()).toEqual([]);
    });
});
