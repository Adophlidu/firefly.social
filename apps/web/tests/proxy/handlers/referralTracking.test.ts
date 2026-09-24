import { NextRequest, NextResponse } from 'next/server.js';
import { afterEach, describe, expect, test, vi } from 'vitest';

import { handleReferralTracking } from '#/proxy/handlers/referralTracking.js';

afterEach(() => vi.unstubAllGlobals());

function run(url: string) {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null)));
    const response = NextResponse.next();
    handleReferralTracking(new NextRequest(url), response);
    return response.headers.getSetCookie();
}

describe('handleReferralTracking cookies', () => {
    test('marks the device and sharer cookies Secure on https', () => {
        const lines = run('https://firefly.social/?sid=alice_1');

        expect(lines).toHaveLength(2);
        for (const line of lines) {
            expect(line).toMatch(/; Secure(;|$)/);
            expect(line).toMatch(/; SameSite=lax(;|$)/i);
            expect(line).toMatch(/; Path=\/(;|$)/);
        }
    });

    test('leaves Secure off on plain http so local dev keeps the cookies', () => {
        const lines = run('http://localhost:3000/?sid=alice_1');

        expect(lines).toHaveLength(2);
        for (const line of lines) {
            expect(line).not.toMatch(/; Secure(;|$)/);
            expect(line).toMatch(/; SameSite=lax(;|$)/i);
        }
    });
});
