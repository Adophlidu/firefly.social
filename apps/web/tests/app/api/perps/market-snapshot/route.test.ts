import { NextRequest } from 'next/server.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { GET } = await import('#/app/api/perps/market-snapshot/route.js');

const MAIN_CTX = { markPx: '64000', prevDayPx: '63000' } as const;
const BUILDER_CTX = { markPx: '128000', prevDayPx: '127000' } as const;

const metas = [
    { universe: [{ name: 'BTC', szDecimals: 5, maxLeverage: 40 }] },
    { universe: [{ name: 'builder-dex:BTC', szDecimals: 5, maxLeverage: 10 }] },
] as const;

function infoResponse(body: unknown) {
    return {
        ok: true,
        status: 200,
        json: async () => body,
    } as const;
}

/** Answers `allPerpMetas` and `metaAndAssetCtxs` per dex; individual dexes can fail. */
function mockHyperliquid(handlers: { metas?: unknown; contextForDex?: (dex: string) => Promise<unknown> }) {
    return vi.fn().mockImplementation(async (_url: unknown, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as { type: string; dex?: string };
        if (body.type === 'allPerpMetas') return infoResponse(handlers.metas ?? metas);
        return infoResponse(await handlers.contextForDex?.(body.dex ?? ''));
    });
}

const request = () => new NextRequest('http://localhost/api/perps/market-snapshot');

describe('GET /api/perps/market-snapshot', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'fetch',
            mockHyperliquid({
                contextForDex: async (dex) => [metas[0], dex === 'builder-dex' ? [BUILDER_CTX] : [MAIN_CTX]],
            }),
        );
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('returns metas and per-dex contexts labelled by coin-name prefix, CDN-cached', async () => {
        const response = await GET(request());

        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=10, stale-while-revalidate=30');
        const payload = (await response.json()) as {
            success: boolean;
            data: { metas: typeof metas; contexts: Array<[string, unknown[]]> };
        };
        expect(payload.success).toBe(true);
        expect(payload.data.metas).toEqual(metas);
        expect(payload.data.contexts).toEqual([
            ['', [MAIN_CTX]],
            ['builder-dex', [BUILDER_CTX]],
        ]);
        // The main dex request omits the parameter, builder dexes are named.
        const requestedTypes = (fetch as ReturnType<typeof vi.fn>).mock.calls.map(([, init]) =>
            JSON.parse(String((init as RequestInit).body)),
        );
        expect(requestedTypes).toEqual([
            { type: 'allPerpMetas' },
            { type: 'metaAndAssetCtxs' },
            { type: 'metaAndAssetCtxs', dex: 'builder-dex' },
        ]);
    });

    test('keeps the other dexes when one context request fails', async () => {
        vi.stubGlobal(
            'fetch',
            mockHyperliquid({
                contextForDex: async (dex) => {
                    if (dex === 'builder-dex') throw new Error('builder dex unavailable');
                    return [metas[0], [MAIN_CTX]];
                },
            }),
        );

        const response = await GET(request());

        expect(response.status).toBe(200);
        const payload = (await response.json()) as {
            data: { metas: typeof metas; contexts: Array<[string, unknown[]]> };
        };
        expect(payload.data.metas).toEqual(metas);
        expect(payload.data.contexts).toEqual([['', [MAIN_CTX]]]);
    });
});
