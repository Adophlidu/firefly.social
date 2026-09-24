import { NextRequest } from 'next/server.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/envs/web', async (importOriginal) => {
    const original = await importOriginal<typeof import('@dimensiondev/envs/web')>();
    return {
        ...original,
        envs: { ...original.envs, internal: { FIREFLY_EXCEPTION_TRACKER_API_KEY: 'tracker-key' } },
    };
});
vi.mock('@dimensiondev/exception-tracker', async (importOriginal) => {
    const original = await importOriginal<typeof import('@dimensiondev/exception-tracker')>();
    return { ...original, isExceptionTrackerEnabled: () => true };
});

import { POST } from '#/app/api/beacon/exceptions/route.js';

function createRequest(body: string, headers: Record<string, string> = {}) {
    return new NextRequest('https://firefly.social/api/beacon/exceptions', {
        method: 'POST',
        body,
        headers: { 'content-type': 'application/json', ...headers },
    });
}

describe('POST /api/beacon/exceptions', () => {
    const upstreamFetch = vi.fn<typeof globalThis.fetch>();

    beforeEach(() => {
        upstreamFetch.mockReset().mockResolvedValue(Response.json({ success: true }, { status: 201 }));
        vi.stubGlobal('fetch', upstreamFetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('forwards the report with the API key in a header and without the client credentials', async () => {
        const response = await POST(
            createRequest('{"exception_type":"error","service_name":"firefly-web"}', {
                cookie: 'twitterToken=secret; next-auth.session-token=jwe',
                authorization: 'Bearer firefly-token',
                'user-agent': 'Mozilla/5.0',
            }),
        );

        expect(response.status).toBe(200);
        expect(upstreamFetch).toHaveBeenCalledOnce();
        const [url, init] = upstreamFetch.mock.calls[0]!;
        expect(url).toBe('https://firefly-exception-tracker.r2d2.to/api/exceptions');
        expect(Object.fromEntries(new Headers(init?.headers))).toEqual({
            'content-type': 'application/json',
            'user-agent': 'Mozilla/5.0',
            'x-api-key': 'tracker-key',
        });
        expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe(
            '{"exception_type":"error","service_name":"firefly-web"}',
        );
    });

    test('rejects an oversized body without contacting the tracker', async () => {
        const response = await POST(createRequest('x'.repeat(256 * 1024 + 1)));

        expect(response.status).toBe(413);
        expect(upstreamFetch).not.toHaveBeenCalled();
    });
});
