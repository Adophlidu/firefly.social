// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { Transformer } from '@napi-rs/image';
import { NextRequest } from 'next/server.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { internal: {}, external: {}, shared: {} },
    SITE_URL: 'https://firefly.social',
}));

// Serve the bundled TTFs from disk instead of fetching them from SITE_URL.
vi.mock('#/services/getSatoriFonts.js', () => ({
    getSatoriFonts: async () =>
        (['Regular', 'Bold'] as const).map((style) => ({
            name: 'Inter',
            weight: style === 'Bold' ? 700 : 400,
            style: 'normal',
            data: readFileSync(
                fileURLToPath(new URL(`../../../../../public/font/Inter-${style}.ttf`, import.meta.url)),
            ),
        })),
}));

const AVATAR_URL = 'https://stamp.firefly.land/avatar/firefly/1?s=240';
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

const position = {
    type: 'position',
    title: 'Will it rain tomorrow?',
    outcome: 'Yes',
    status: 'active',
    pnlRate: 12.5,
    totalCost: 100,
    avgPrice: 0.42,
    currentPnl: 12.5,
    identity: { displayName: 'alice', avatarUrl: AVATAR_URL },
};

function post(body: unknown) {
    return new NextRequest('http://localhost/api/polymarket/share-image', {
        method: 'POST',
        body: JSON.stringify(body),
    });
}

async function pngSize(response: Response) {
    const bytes = Buffer.from(await response.arrayBuffer());
    const transformer = new Transformer(bytes);
    const metadata = await transformer.metadata();
    const pixels = await transformer.rawPixels();
    // Alpha just above the bottom edge, mid-width: the opaque frame gradient. Transparent here means
    // the card was drawn into only part of the canvas (see rasterizeSvg).
    const bottomAlpha = pixels[((metadata.height - 10) * metadata.width + metadata.width / 2) * 4 + 3];
    return { signature: [...bytes.subarray(0, 4)], width: metadata.width, height: metadata.height, bottomAlpha };
}

describe('Polymarket share image route', () => {
    let fetchMock: ReturnType<typeof vi.fn>;
    const remoteFetches = () =>
        fetchMock.mock.calls.map(([input]) => String(input)).filter((url) => !url.startsWith('data:'));

    beforeEach(async () => {
        // A WebP avatar: resvg cannot decode WebP, so this proves the PNG re-encode path.
        const webp = await new Transformer(
            await Transformer.fromRgbaPixels(new Uint8Array(4 * 16 * 16).fill(200), 16, 16).png(),
        ).webp();
        const realFetch = globalThis.fetch;
        // satori loads its inlined yoga wasm through fetch(data:...); only remote images are faked.
        fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
            String(input).startsWith('data:')
                ? realFetch(input, init)
                : new Response(new Uint8Array(webp), { headers: { 'content-type': 'image/webp' } }),
        );
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('renders a position card to a 750x1060 PNG with a WebP avatar', async () => {
        const { POST } = await import('#/app/api/polymarket/share-image/route.js');
        const response = await POST(post(position));

        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('image/png');
        expect(await pngSize(response)).toEqual({
            signature: PNG_SIGNATURE,
            width: 750,
            height: 1060,
            bottomAlpha: 255,
        });
        expect(remoteFetches()).toContain(AVATAR_URL);
    }, 30_000);

    test('renders a winnings card', async () => {
        const { POST } = await import('#/app/api/polymarket/share-image/route.js');
        const response = await POST(
            post({
                type: 'winnings',
                totalWon: 240,
                identity: { displayName: 'alice' },
                items: [{ title: 'Market A', cost: 100, won: 240, pnlRate: 140 }],
            }),
        );

        expect(response.status).toBe(200);
        expect((await pngSize(response)).width).toBe(750);
    }, 30_000);

    test('never fetches images from hosts outside the allow-list', async () => {
        const { POST } = await import('#/app/api/polymarket/share-image/route.js');
        const response = await POST(
            post({ ...position, identity: { displayName: 'alice', avatarUrl: 'http://169.254.169.254/latest' } }),
        );

        expect(response.status).toBe(200);
        expect(remoteFetches()).toEqual([]);
    }, 30_000);

    test('rejects malformed params with 400', async () => {
        const { POST } = await import('#/app/api/polymarket/share-image/route.js');

        expect((await POST(post({ ...position, status: 'pending' }))).status).toBe(400);
        expect((await POST(post({ ...position, title: 'x'.repeat(301) }))).status).toBe(400);
        expect((await POST(post({ type: 'unknown' }))).status).toBe(400);
    });
});
