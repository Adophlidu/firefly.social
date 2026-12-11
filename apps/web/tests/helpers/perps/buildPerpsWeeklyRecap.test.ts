import { describe, expect, it } from 'vitest';

import {
    buildPerpsWeeklyRecap,
    computePerpsWeekReturn,
    PERPS_WEEKLY_RECAP_WINDOW_MS,
    type PerpsRecapFill,
} from '#/helpers/perps/buildPerpsWeeklyRecap.js';
import type { PerpsPortfolioPeriods } from '#/helpers/perps/selectPerpsPortfolioSeries.js';

const NOW = Date.UTC(2026, 11, 10, 12);
const DAY = 24 * 60 * 60 * 1000;

let nextOid = 1;

function fill(overrides: Partial<PerpsRecapFill>): PerpsRecapFill {
    return {
        coin: 'BTC',
        px: '110',
        sz: '1',
        time: NOW - DAY,
        startPosition: '1',
        dir: 'Close Long',
        closedPnl: '10',
        oid: nextOid++,
        ...overrides,
    };
}

function open(overrides: Partial<PerpsRecapFill>): PerpsRecapFill {
    return fill({ dir: 'Open Long', startPosition: '0', closedPnl: '0', ...overrides });
}

function portfolio(
    accountValue: Array<[number, string]>,
    pnl: Array<[number, string]>,
    period = 'perpWeek',
): PerpsPortfolioPeriods {
    return [[period, { accountValueHistory: accountValue, pnlHistory: pnl }]];
}

describe('buildPerpsWeeklyRecap', () => {
    it('returns null without fills', () => {
        expect(buildPerpsWeeklyRecap({ fills: [], now: NOW })).toBeNull();
    });

    it('returns null when the week only opened positions', () => {
        const fills = [open({}), open({ coin: 'ETH', dir: 'Open Short' })];
        expect(buildPerpsWeeklyRecap({ fills, now: NOW })).toBeNull();
    });

    it('ignores closes outside the 7-day window', () => {
        const fills = [fill({ time: NOW - PERPS_WEEKLY_RECAP_WINDOW_MS - 1 }), fill({ time: NOW + 1 })];
        expect(buildPerpsWeeklyRecap({ fills, now: NOW })).toBeNull();
    });

    it('counts wins and losses per closing order and the long share', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [
                // One order filled in two parts: one trade.
                fill({ oid: 100, px: '110', sz: '1', startPosition: '2', closedPnl: '10' }),
                fill({ oid: 100, px: '110', sz: '1', startPosition: '1', closedPnl: '10' }),
                // A losing long.
                fill({ oid: 101, px: '90', closedPnl: '-10' }),
                // A winning short.
                fill({ oid: 102, coin: 'ETH', dir: 'Close Short', startPosition: '-1', px: '90', closedPnl: '10' }),
                // Breakeven counts as a trade, not a win.
                fill({ oid: 103, px: '100', closedPnl: '0' }),
            ],
            now: NOW,
        });
        expect(recap).toMatchObject({ closedTrades: 4, winRate: 50, longShare: 75 });
    });

    it('picks the best trade by the price move in its favour, without leverage', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [
                // Long 100 → 110: +10%.
                fill({ oid: 1, coin: 'BTC', px: '110', sz: '2', startPosition: '2', closedPnl: '20' }),
                // Short 100 → 80: +20%.
                fill({
                    oid: 2,
                    coin: 'ETH',
                    dir: 'Close Short',
                    px: '80',
                    sz: '1',
                    startPosition: '-1',
                    closedPnl: '20',
                }),
                // Long 100 → 50: -50%.
                fill({ oid: 3, coin: 'SOL', px: '50', sz: '1', closedPnl: '-50' }),
            ],
            now: NOW,
        });
        expect(recap?.bestTrade).toEqual({ coin: 'ETH', percent: 20 });
    });

    it('counts only the closing part of a flip', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [fill({ dir: 'Long > Short', px: '110', sz: '3', startPosition: '1', closedPnl: '10' })],
            now: NOW,
        });
        expect(recap).toMatchObject({ closedTrades: 1, winRate: 100, longShare: 100 });
        expect(recap?.bestTrade).toEqual({ coin: 'BTC', percent: 10 });
    });

    it('treats a liquidation that realised PnL as a closed trade on the side it started from', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [fill({ dir: 'Liquidated Isolated Short', startPosition: '-1', px: '150', closedPnl: '-50' })],
            now: NOW,
        });
        expect(recap).toMatchObject({ closedTrades: 1, winRate: 0, longShare: 0 });
        expect(recap?.bestTrade).toEqual({ coin: 'BTC', percent: -50 });
    });

    it('names the market with the most notional across mixed markets, opens included', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [
                fill({ coin: 'BTC', px: '100', sz: '1' }),
                open({ coin: 'xyz:TSLA', px: '400', sz: '10' }),
                fill({ coin: 'ETH', px: '10', sz: '5' }),
            ],
            now: NOW,
        });
        expect(recap?.mostTradedCoin).toBe('xyz:TSLA');
    });

    it('leaves spot fills out', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [
                fill({ coin: '@107', dir: 'Sell', px: '1000', sz: '100', closedPnl: '50' }),
                fill({ coin: 'PURR/USDC', dir: 'Sell', closedPnl: '5' }),
                fill({ coin: 'BTC' }),
            ],
            now: NOW,
        });
        expect(recap).toMatchObject({ closedTrades: 1, mostTradedCoin: 'BTC' });
    });

    it('omits the best trade when no entry can be derived', () => {
        const recap = buildPerpsWeeklyRecap({
            // An exit notional of 10 with a realised PnL of 20 would mean a negative entry.
            fills: [fill({ px: '10', sz: '1', closedPnl: '20' })],
            now: NOW,
        });
        expect(recap).not.toBeNull();
        expect(recap).not.toHaveProperty('bestTrade');
    });

    it('omits the week return without portfolio data', () => {
        const recap = buildPerpsWeeklyRecap({ fills: [fill({})], now: NOW });
        expect(recap).not.toHaveProperty('weekReturn');
        expect(recap).toMatchObject({ startTime: NOW - PERPS_WEEKLY_RECAP_WINDOW_MS, endTime: NOW });
    });

    it('carries the week return when the portfolio has one', () => {
        const recap = buildPerpsWeeklyRecap({
            fills: [fill({})],
            portfolio: portfolio(
                [
                    [0, '1000'],
                    [10, '1100'],
                ],
                [
                    [0, '0'],
                    [10, '100'],
                ],
            ),
            now: NOW,
        });
        expect(recap?.weekReturn).toBe(10);
    });

    it('never carries a dollar amount', () => {
        const recap = buildPerpsWeeklyRecap({ fills: [fill({ px: '61631', closedPnl: '1234' })], now: NOW });
        expect(Object.keys(recap ?? {}).toSorted()).toEqual(
            ['bestTrade', 'closedTrades', 'endTime', 'longShare', 'mostTradedCoin', 'startTime', 'winRate'].toSorted(),
        );
    });
});

describe('computePerpsWeekReturn', () => {
    it('is undefined without data or with a single point', () => {
        expect(computePerpsWeekReturn(undefined)).toBeUndefined();
        expect(computePerpsWeekReturn(portfolio([[0, '100']], [[0, '0']]))).toBeUndefined();
        expect(computePerpsWeekReturn(portfolio([[0, '100']], [[0, '0']], 'week'))).toBeUndefined();
    });

    it('divides the PnL by the starting value when no money moved', () => {
        const periods = portfolio(
            [
                [0, '1000'],
                [5, '950'],
                [10, '1050'],
            ],
            [
                [0, '0'],
                [5, '-50'],
                [10, '50'],
            ],
        );
        expect(computePerpsWeekReturn(periods)).toBe(5);
    });

    it('weights a deposit by the time it was invested instead of counting it as profit', () => {
        // 1000 at the start, 1000 deposited halfway, 150 PnL by the end: base = 1000 + 1000 × 0.5 = 1500, so 10%, not 150 / 1000 = 15%.
        const periods = portfolio(
            [
                [0, '1000'],
                [5, '2000'],
                [10, '2150'],
            ],
            [
                [0, '0'],
                [5, '0'],
                [10, '150'],
            ],
        );
        expect(computePerpsWeekReturn(periods)).toBe(10);
    });

    it('is undefined for an account funded from zero within the week', () => {
        const periods = portfolio(
            [
                [0, '0'],
                [10, '1100'],
            ],
            [
                [0, '0'],
                [10, '100'],
            ],
        );
        expect(computePerpsWeekReturn(periods)).toBeUndefined();
    });

    it('is undefined when the two histories do not line up', () => {
        const periods = portfolio(
            [
                [0, '1000'],
                [10, '1100'],
            ],
            [
                [1, '0'],
                [11, '100'],
            ],
        );
        expect(computePerpsWeekReturn(periods)).toBeUndefined();
    });
});
