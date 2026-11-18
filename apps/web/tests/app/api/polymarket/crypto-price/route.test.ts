import { NextRequest } from 'next/server.js';
import { beforeEach, describe, expect, test, vi } from 'vitest';

const fetchJson = vi.hoisted(() => vi.fn());

vi.mock('#/helpers/fetchJson.js', () => ({ fetchJson }));

const { GET } = await import('#/app/api/polymarket/crypto-price/route.js');

const request = () =>
    new NextRequest(
        'http://localhost/api/polymarket/crypto-price?symbol=BTC&variant=fifteen&eventStartTime=2026-11-18T00:00:00Z&endDate=2026-11-18T00:15:00Z',
    );

function upstream(completed: boolean) {
    return {
        cached: false,
        completed,
        incomplete: !completed,
        openPrice: 100,
        closePrice: completed ? 101 : null,
        timestamp: 0,
    };
}

describe('GET /api/polymarket/crypto-price', () => {
    beforeEach(() => {
        fetchJson.mockReset();
    });

    test('caches a completed window for a day', async () => {
        fetchJson.mockResolvedValue(upstream(true));
        const response = await GET(request());

        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=86400');
    });

    test('caches a live window briefly', async () => {
        fetchJson.mockResolvedValue(upstream(false));
        const response = await GET(request());

        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=30, stale-while-revalidate=30');
    });
});
