import { describe, expect, it } from 'vitest';

import { resolveTopOutcomes } from '#/helpers/prediction/resolveTopOutcomes.js';
import type { BetsMarketDataForUI } from '#/types/prediction.js';

function createMarket(id: string, prices: string[], overrides?: Partial<BetsMarketDataForUI>): BetsMarketDataForUI {
    return {
        id,
        conditionId: id,
        questionId: id,
        title: `Market ${id}`,
        volume: '0',
        isResolved: false,
        isClosed: false,
        createTime: 0,
        outcomes: prices.map((price, i) => ({ id: `${id}-${i}`, label: i === 0 ? 'Yes' : 'No', price })),
        ...overrides,
    };
}

describe('resolveTopOutcomes', () => {
    it('returns nothing for an event without markets', () => {
        expect(resolveTopOutcomes({ markets: [] })).toEqual([]);
    });

    it('ranks the outcomes of a single-market event', () => {
        const result = resolveTopOutcomes({ markets: [createMarket('a', ['0.28', '0.72'])] });
        expect(result).toEqual([
            { id: 'a-1', label: 'No', percent: 72 },
            { id: 'a-0', label: 'Yes', percent: 28.000000000000004 },
        ]);
    });

    it('ranks grouped markets by their Yes price and keeps the top two', () => {
        const result = resolveTopOutcomes({
            markets: [
                createMarket('a', ['0.1', '0.9']),
                createMarket('b', ['0.66', '0.34']),
                createMarket('c', ['0.2']),
            ],
        });
        expect(result.map((x) => [x.id, x.label])).toEqual([
            ['b', 'Market b'],
            ['c', 'Market c'],
        ]);
    });

    it('skips closed markets while an open one remains', () => {
        const result = resolveTopOutcomes({
            markets: [
                createMarket('a', ['1', '0'], { isClosed: true }),
                createMarket('b', ['0.4', '0.6']),
                createMarket('c', ['0.3', '0.7']),
            ],
        });
        expect(result.map((x) => x.id)).toEqual(['b', 'c']);
    });

    it('falls back to closed markets when every market is closed', () => {
        const result = resolveTopOutcomes({
            markets: [
                createMarket('a', ['1', '0'], { isClosed: true }),
                createMarket('b', ['0', '1'], { isResolved: true }),
            ],
        });
        expect(result.map((x) => x.id)).toEqual(['a', 'b']);
    });

    it('skips grouped options that already read 100% while another remains', () => {
        const result = resolveTopOutcomes({
            markets: [
                createMarket('a', ['0.996', '0.004']),
                createMarket('b', ['0.9945', '0.0055']),
                createMarket('c', ['0.675', '0.325']),
                createMarket('d', ['1', '0']),
            ],
        });
        expect(result.map((x) => x.id)).toEqual(['b', 'c']);
    });

    it('keeps the top options when every grouped option reads 100%', () => {
        const result = resolveTopOutcomes({
            markets: [
                createMarket('a', ['0.996', '0.004']),
                createMarket('b', ['1', '0']),
                createMarket('c', ['0.999', '0.001']),
            ],
        });
        expect(result.map((x) => x.id)).toEqual(['b', 'c']);
    });

    it('treats an unparsable price as 0 and clamps to 0..100', () => {
        const result = resolveTopOutcomes({ markets: [createMarket('a', ['oops', '1.4'])] });
        expect(result.map((x) => x.percent)).toEqual([100, 0]);
    });
});
