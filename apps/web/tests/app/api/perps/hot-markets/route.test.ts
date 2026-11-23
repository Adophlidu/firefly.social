import { NextRequest } from 'next/server.js';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { GET } = await import('#/app/api/perps/hot-markets/route.js');

const NOW = Date.UTC(2026, 10, 23, 12, 7);
const LAST_COMPLETE_CANDLE = Date.UTC(2026, 10, 23, 11, 45);
const QUARTER_HOUR = 15 * 60 * 1000;

const mainMeta = { universe: [{ name: 'BTC' }, { name: 'HYPE' }, { name: 'OLD', isDelisted: true }] };
const builderMeta = { universe: [{ name: 'xyz:TSLA' }] };
const mainContexts = [
    { markPx: '61000', prevDayPx: '60000', dayNtlVlm: '3000000000', funding: '0.0000125' },
    { markPx: '40', prevDayPx: '39.9', dayNtlVlm: '500000000', funding: '0.0000125' },
    { markPx: '1', prevDayPx: '0.5', dayNtlVlm: '900000000', funding: '0.0000125' },
];
const builderContexts = [{ markPx: '330', prevDayPx: '300', dayNtlVlm: '80000000', funding: '0.0000125' }];

/** Four recent candles with `recent` trades each over a day of candles with 100 each. */
function candles(recent: number) {
    return Array.from({ length: 100 }, (_, index) => ({
        t: LAST_COMPLETE_CANDLE - index * QUARTER_HOUR,
        n: index < 4 ? recent : 100,
    }));
}

function infoResponse(body: unknown) {
    return { ok: true, status: 200, json: async () => body } as const;
}

interface InfoBody {
    type: string;
    dex?: string;
    req?: { coin: string; interval: string; startTime: number };
}

function mockHyperliquid(handlers: {
    contextsForDex?: (dex: string) => Promise<unknown>;
    candlesForCoin?: (coin: string) => Promise<unknown>;
}) {
    return vi.fn().mockImplementation(async (_url: unknown, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as InfoBody;
        if (body.type === 'allPerpMetas') return infoResponse([mainMeta, builderMeta]);
        if (body.type === 'metaAndAssetCtxs') {
            const dex = body.dex ?? '';
            return infoResponse(
                handlers.contextsForDex
                    ? await handlers.contextsForDex(dex)
                    : dex === 'xyz'
                      ? [builderMeta, builderContexts]
                      : [mainMeta, mainContexts],
            );
        }
        const coin = body.req?.coin ?? '';
        return infoResponse(handlers.candlesForCoin ? await handlers.candlesForCoin(coin) : candles(100));
    });
}

const request = () => new NextRequest('http://localhost/api/perps/hot-markets');

async function readHotMarkets() {
    const response = await GET(request());
    const payload = (await response.json()) as { success: boolean; data: unknown };
    return { response, payload };
}

describe('GET /api/perps/hot-markets', () => {
    beforeEach(() => {
        vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    test('ranks markets from every dex and tags a trade surge, CDN-cached', async () => {
        vi.stubGlobal(
            'fetch',
            mockHyperliquid({ candlesForCoin: async (coin) => candles(coin === 'HYPE' ? 320 : 100) }),
        );

        const { response, payload } = await readHotMarkets();

        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=120, stale-while-revalidate=600');
        expect(payload.success).toBe(true);
        // The delisted market never shows, whatever its numbers.
        expect(payload.data).toEqual([
            { coin: 'HYPE', reason: 'trades', surge: 3.2 },
            { coin: 'xyz:TSLA', reason: 'move' },
            { coin: 'BTC', reason: 'volume' },
        ]);
    });

    test('asks for 15-minute candles covering the last hour and the day before it', async () => {
        const fetchMock = mockHyperliquid({});
        vi.stubGlobal('fetch', fetchMock);

        await readHotMarkets();

        const candleRequests = fetchMock.mock.calls
            .map(([, init]) => JSON.parse(String((init as RequestInit).body)) as InfoBody)
            .filter(({ type }) => type === 'candleSnapshot');
        expect(candleRequests.map(({ req }) => req?.coin).toSorted()).toEqual(['BTC', 'HYPE', 'xyz:TSLA']);
        for (const { req } of candleRequests) {
            expect(req?.interval).toBe('15m');
            expect(req?.startTime).toBeLessThanOrEqual(LAST_COMPLETE_CANDLE - 25 * 4 * QUARTER_HOUR + QUARTER_HOUR);
        }
    });

    test('a failed candle request only costs that market its surge tag', async () => {
        vi.stubGlobal(
            'fetch',
            mockHyperliquid({
                candlesForCoin: async (coin) => {
                    if (coin === 'HYPE') throw new Error('candles unavailable');
                    return candles(100);
                },
            }),
        );

        const { payload } = await readHotMarkets();

        expect(payload.data).toEqual([
            { coin: 'xyz:TSLA', reason: 'move' },
            { coin: 'BTC', reason: 'volume' },
            { coin: 'HYPE', reason: 'volume' },
        ]);
    });

    test('keeps the other dexes when one context request fails', async () => {
        vi.stubGlobal(
            'fetch',
            mockHyperliquid({
                contextsForDex: async (dex) => {
                    if (dex === 'xyz') throw new Error('builder dex unavailable');
                    return [mainMeta, mainContexts];
                },
            }),
        );

        const { payload } = await readHotMarkets();

        expect(payload.data).toEqual([
            { coin: 'BTC', reason: 'volume' },
            { coin: 'HYPE', reason: 'volume' },
        ]);
    });

    test('fails without a cacheable body when no dex answers', async () => {
        vi.stubGlobal(
            'fetch',
            mockHyperliquid({
                contextsForDex: async () => {
                    throw new Error('Hyperliquid unavailable');
                },
            }),
        );

        const { response, payload } = await readHotMarkets();

        expect(response.status).toBeGreaterThanOrEqual(500);
        expect(payload.success).toBe(false);
        expect(response.headers.get('Cache-Control')).toBeNull();
    });
});
