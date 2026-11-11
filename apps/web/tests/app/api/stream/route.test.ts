import { NextRequest } from 'next/server.js';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

const RELAY = 'http://relay.example:9901';

vi.mock('#/providers/firefly/prediction/getFifaLiveStreams.js', () => ({
    getFifaLiveStreams: vi.fn(async () => [{ name: 'a', title: 'A', url: `${RELAY}/live/index.m3u8` }]),
}));

vi.mock('#/libs/Logger.js', () => ({
    logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

const request = (url: string) => new NextRequest(`http://localhost/api/stream?url=${encodeURIComponent(url)}`);

function upstream(body: string, init: ResponseInit, finalUrl: string) {
    const response = new Response(body, init);
    Object.defineProperty(response, 'url', { value: finalUrl });
    return response;
}

describe('/api/stream', () => {
    beforeAll(async () => {
        await import('#/app/api/stream/route.js');
    }, 60_000);

    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('rewrites and serves a playlist from an allowed origin', async () => {
        const url = `${RELAY}/live/index.m3u8`;
        fetchMock.mockResolvedValue(
            upstream('#EXTM3U\nseg-1.ts\n', { headers: { 'content-type': 'application/vnd.apple.mpegurl' } }, url),
        );
        const { GET } = await import('#/app/api/stream/route.js');

        const response = await GET(request(url));

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('application/vnd.apple.mpegurl');
        expect(await response.text()).toContain('https://relay.example:9901/live/seg-1.ts');
    });

    test('does not pass non-playlist content through', async () => {
        const url = `${RELAY}/evil.html`;
        fetchMock.mockResolvedValue(
            upstream('<script>alert(1)</script>', { headers: { 'content-type': 'text/html' } }, url),
        );
        const { GET } = await import('#/app/api/stream/route.js');

        const response = await GET(request(url));

        expect(response.status).toBe(415);
        expect(await response.text()).not.toContain('<script>');
    });

    test('rejects a redirect that leaves the allowlist', async () => {
        fetchMock.mockResolvedValue(
            upstream(
                '#EXTM3U\n',
                { headers: { 'content-type': 'application/vnd.apple.mpegurl' } },
                'https://attacker.example/index.m3u8',
            ),
        );
        const { GET } = await import('#/app/api/stream/route.js');

        const response = await GET(request(`${RELAY}/live/index.m3u8`));

        expect(response.status).toBe(403);
    });

    test('rejects origins outside the allowlist', async () => {
        const { GET } = await import('#/app/api/stream/route.js');

        const response = await GET(request('https://attacker.example/index.m3u8'));

        expect(response.status).toBe(403);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
