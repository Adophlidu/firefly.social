import { NextRequest } from 'next/server.js';
import { afterEach, describe, expect, test, vi } from 'vitest';

const { GET } = await import('#/app/api/perps/leaderboard/route.js');

function row(address: string, pnl: number) {
    const performance = { pnl: String(pnl), roi: '0.1', vlm: '1000' };
    return {
        ethAddress: address,
        accountValue: '250000',
        displayName: null,
        prize: 0,
        windowPerformances: ['day', 'week', 'month', 'allTime'].map((window) => [window, performance]),
    };
}

function stubLeaderboard(response: { ok: boolean; status: number; body?: unknown }) {
    const fetchMock = vi.fn().mockResolvedValue({
        ok: response.ok,
        status: response.status,
        json: async () => response.body,
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

const request = () => new NextRequest('http://localhost/api/perps/leaderboard');

describe('GET /api/perps/leaderboard', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    test('returns the trimmed leaderboard, CDN-cached', async () => {
        const fetchMock = stubLeaderboard({
            ok: true,
            status: 200,
            body: { leaderboardRows: [row('0xA', 10), row('0xB', 20)] },
        });

        const response = await GET(request());
        const payload = (await response.json()) as {
            success: boolean;
            data: { traders: Array<{ address: string }>; rankings: { week: { pnl: number[] } } };
        };

        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('public, s-maxage=600, stale-while-revalidate=3600');
        expect(payload.success).toBe(true);
        expect(payload.data.rankings.week.pnl.map((index) => payload.data.traders[index].address)).toEqual([
            '0xb',
            '0xa',
        ]);
        expect(fetchMock.mock.calls[0][0]).toBe('https://stats-data.hyperliquid.xyz/Mainnet/leaderboard');
    });

    test.each([
        ['upstream error', { ok: false, status: 503 }],
        ['an unexpected shape', { ok: true, status: 200, body: { rows: [] } }],
        ['an empty file', { ok: true, status: 200, body: { leaderboardRows: [] } }],
    ])('fails without a cacheable body on %s', async (_name, upstream) => {
        stubLeaderboard(upstream);

        const response = await GET(request());
        const payload = (await response.json()) as { success: boolean };

        expect(response.status).toBeGreaterThanOrEqual(500);
        expect(payload.success).toBe(false);
        expect(response.headers.get('Cache-Control')).toBeNull();
    });
});
