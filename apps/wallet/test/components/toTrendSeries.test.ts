import { describe, expect, it } from 'vitest';

import { toTrendSeries } from '#/components/FireflyWallet/PortfolioChart.js';

describe('toTrendSeries', () => {
    it('returns null for undefined and empty input', () => {
        expect(toTrendSeries(undefined)).toBeNull();
        expect(toTrendSeries([])).toBeNull();
    });

    it('sorts points oldest-first and maps values to numbers', () => {
        const series = toTrendSeries([
            { timestamp: 300, value: '3.5' },
            { timestamp: 100, value: '1.5' },
            { timestamp: 200, value: '2.5' },
        ]);
        expect(series).toEqual([1.5, 2.5, 3.5]);
    });

    it('does not mutate the input array', () => {
        const points = [
            { timestamp: 2, value: '2' },
            { timestamp: 1, value: '1' },
        ];
        toTrendSeries(points);
        expect(points).toEqual([
            { timestamp: 2, value: '2' },
            { timestamp: 1, value: '1' },
        ]);
    });
});
