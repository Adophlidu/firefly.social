import { describe, expect, it } from 'vitest';

import { mergePerpsRecentTrades, type PerpsRecentTrade } from '#/components/Perps/hooks/usePerpsRecentTrades.js';
import { computePerpsTradesRatio } from '#/components/Perps/PerpsLiveTradesPanel.js';

function createTrade(overrides: Partial<PerpsRecentTrade> & Pick<PerpsRecentTrade, 'tid' | 'time'>): PerpsRecentTrade {
    return {
        coin: 'BTC',
        side: 'B',
        px: '95000',
        sz: '0.1',
        hash: '0x0000000000000000000000000000000000000000000000000000000000000001',
        ...overrides,
    };
}

describe('mergePerpsRecentTrades', () => {
    it('deduplicates by tid and hash and sorts newest first', () => {
        const existing = [createTrade({ tid: 1, time: 1000 }), createTrade({ tid: 2, time: 2000 })];
        const incoming = [
            createTrade({ tid: 2, time: 2000, px: '95100' }),
            createTrade({ tid: 3, time: 3000 }),
            createTrade({ tid: 4, time: 2000 }),
        ];

        const merged = mergePerpsRecentTrades(existing, incoming);
        expect(merged.map((item) => item.tid)).toEqual([3, 4, 2, 1]);
        expect(merged.find((item) => item.tid === 2)?.px).toBe('95100');
    });

    it('caps the list at maxItems keeping the most recent trades', () => {
        const incoming = [
            createTrade({ tid: 1, time: 1000 }),
            createTrade({ tid: 2, time: 2000 }),
            createTrade({ tid: 3, time: 3000 }),
            createTrade({ tid: 4, time: 4000 }),
        ];

        const merged = mergePerpsRecentTrades([], incoming, 2);
        expect(merged.map((item) => item.tid)).toEqual([4, 3]);
    });

    it('returns the existing array reference when incoming is empty', () => {
        const existing = [createTrade({ tid: 1, time: 1000 })];
        expect(mergePerpsRecentTrades(existing, [])).toBe(existing);
    });
});

describe('computePerpsTradesRatio', () => {
    it('returns null for an empty trade list', () => {
        expect(computePerpsTradesRatio([])).toBeNull();
    });

    it('weights buy vs sell ratio by USD notional volume', () => {
        const ratio = computePerpsTradesRatio([
            createTrade({ tid: 1, time: 1000, side: 'B', px: '50000', sz: '0.6' }),
            createTrade({ tid: 2, time: 2000, side: 'A', px: '50000', sz: '0.2' }),
        ]);

        expect(ratio).toEqual({
            buyPercent: 75,
            sellPercent: 25,
            buyVolume: 30000,
            sellVolume: 10000,
            buyCount: 1,
            sellCount: 1,
        });
    });

    it('never rounds a side that traded down to 0%', () => {
        const ratio = computePerpsTradesRatio([
            createTrade({ tid: 1, time: 1000, side: 'B', px: '50000', sz: '0.001' }),
            createTrade({ tid: 2, time: 2000, side: 'A', px: '50000', sz: '10' }),
        ]);

        expect(ratio?.buyPercent).toBe(1);
        expect(ratio?.sellPercent).toBe(99);
    });
});
