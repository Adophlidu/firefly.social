import { describe, expect, test } from 'vitest';

import { type PerpsPortfolioPeriods, selectPerpsPortfolioSeries } from '#/helpers/perps/selectPerpsPortfolioSeries.js';

const periods: PerpsPortfolioPeriods = [
    ['week', { accountValueHistory: [[1_000, '999']], pnlHistory: [[1_000, '999']] }],
    [
        'perpWeek',
        {
            accountValueHistory: [
                [1_000, '100'],
                [2_000, '150'],
            ],
            pnlHistory: [
                [1_000, '0'],
                [2_000, '-20'],
                [3_000, '35.5'],
            ],
        },
    ],
];

describe('selectPerpsPortfolioSeries', () => {
    test('reads the perps-only period and converts times to seconds', () => {
        const series = selectPerpsPortfolioSeries(periods, 'week', 'pnl');

        expect(series?.points).toEqual([
            { timestamp: 1, value: '0' },
            { timestamp: 2, value: '-20' },
            { timestamp: 3, value: '35.5' },
        ]);
        expect(series?.change).toBe(35.5);
        expect(series?.latest).toBe(35.5);
    });

    test('measures the account value change over the window', () => {
        expect(selectPerpsPortfolioSeries(periods, 'week', 'accountValue')).toMatchObject({ change: 50, latest: 150 });
    });

    test('is undefined for a missing period or an empty history', () => {
        expect(selectPerpsPortfolioSeries(periods, 'day', 'pnl')).toBeUndefined();
        expect(selectPerpsPortfolioSeries(undefined, 'week', 'pnl')).toBeUndefined();
    });
});
