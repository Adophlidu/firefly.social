// @vitest-environment node
import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@dimensiondev/envs/web', () => ({
    envs: { internal: {}, external: {}, shared: {} },
    SITE_URL: 'https://firefly.social',
}));

const createPerpsShareImage = vi.fn(async () => Buffer.from('position'));
const createPerpsRecapShareImage = vi.fn(async () => Buffer.from('recap'));

vi.mock('#/services/perpsShareImage/index.js', () => ({ createPerpsShareImage, createPerpsRecapShareImage }));

const NOW = Date.UTC(2026, 11, 10, 12);

const recap = {
    variant: 'recap',
    closedTrades: 12,
    winRate: 66,
    longShare: 75,
    mostTradedCoin: 'xyz:TSLA',
    bestTrade: { coin: 'BTC', percent: 12.3 },
    weekReturn: 8.5,
    endTime: NOW - 1000,
    identity: { displayName: 'alice' },
};

const position = {
    coin: 'BTC',
    side: 'long',
    leverage: 10,
    roe: 12,
    entryPrice: '$100.0',
    markPrice: '$110.0',
    identity: { displayName: 'alice' },
};

function post(body: unknown) {
    return new NextRequest('http://localhost/api/perps/share-image', { method: 'POST', body: JSON.stringify(body) });
}

describe('Perps share image route', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(NOW);
        createPerpsShareImage.mockClear();
        createPerpsRecapShareImage.mockClear();
    });

    test('keeps rendering the position card without a variant', async () => {
        const { POST } = await import('#/app/api/perps/share-image/route.js');
        const response = await POST(post(position));
        expect(response.status).toBe(200);
        expect(createPerpsShareImage).toHaveBeenCalledWith(position);
        expect(createPerpsRecapShareImage).not.toHaveBeenCalled();
    });

    test('renders the recap card with its params', async () => {
        const { POST } = await import('#/app/api/perps/share-image/route.js');
        const response = await POST(post(recap));
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('image/png');
        expect(createPerpsRecapShareImage).toHaveBeenCalledWith(recap);
        expect(createPerpsShareImage).not.toHaveBeenCalled();
    });

    test('accepts a recap without its optional figures', async () => {
        const { POST } = await import('#/app/api/perps/share-image/route.js');
        const { mostTradedCoin, bestTrade, weekReturn, ...minimal } = recap;
        expect((await POST(post(minimal))).status).toBe(200);
        expect(createPerpsRecapShareImage).toHaveBeenCalledWith(minimal);
    });

    test('clamps huge percents and a future end time', async () => {
        const { POST } = await import('#/app/api/perps/share-image/route.js');
        await POST(
            post({ ...recap, weekReturn: 1e12, bestTrade: { coin: 'BTC', percent: -1e12 }, endTime: NOW + 1e9 }),
        );
        expect(createPerpsRecapShareImage).toHaveBeenCalledWith(
            expect.objectContaining({
                weekReturn: 1_000_000,
                bestTrade: { coin: 'BTC', percent: -1_000_000 },
                endTime: NOW,
            }),
        );
    });

    test('rejects malformed recap params with 400', async () => {
        const { POST } = await import('#/app/api/perps/share-image/route.js');
        const invalid = [
            { ...recap, closedTrades: 0 },
            { ...recap, closedTrades: 1.5 },
            { ...recap, winRate: 101 },
            { ...recap, longShare: -1 },
            { ...recap, mostTradedCoin: '../etc' },
            { ...recap, bestTrade: { coin: 'BTC' } },
            { ...recap, weekReturn: 'NaN' },
            { ...recap, endTime: 0 },
            { ...recap, identity: { displayName: '' } },
            { variant: 'recap' },
        ];
        for (const body of invalid) expect((await POST(post(body))).status).toBe(400);
        expect(createPerpsRecapShareImage).not.toHaveBeenCalled();
    });
});
