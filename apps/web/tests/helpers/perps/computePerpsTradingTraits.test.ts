import { describe, expect, test } from 'vitest';

import {
    computePerpsTradingTraits,
    groupPerpsFillsByOrder,
    type PerpsTraitFill,
} from '#/helpers/perps/computePerpsTradingTraits.js';

let nextOrderId = 1;

function fill(overrides: Partial<PerpsTraitFill> & { closedPnl?: string } = {}): PerpsTraitFill {
    return {
        coin: 'BTC',
        px: '100',
        sz: '1',
        dir: 'Open Long',
        closedPnl: '0',
        fee: '0',
        oid: nextOrderId++,
        time: 1_000,
        side: 'B',
        ...overrides,
    };
}

function close(closedPnl: number, overrides: Partial<PerpsTraitFill> = {}) {
    return fill({ dir: 'Close Long', closedPnl: String(closedPnl), ...overrides });
}

describe('computePerpsTradingTraits', () => {
    test('counts a closing order once, however many pieces filled it', () => {
        const traits = computePerpsTradingTraits([
            close(30, { oid: 900 }),
            close(-10, { oid: 900 }),
            close(-5),
            close(-5),
            close(-5),
            close(8),
        ]);

        expect(traits.closedTrades).toBe(5);
        // Order 900 nets +20 and one other order won: 2 of 5.
        expect(traits.winRate).toBe(0.4);
    });

    test('a close that earns less than its fees is not a win', () => {
        const fills = [
            close(1, { fee: '2' }),
            close(5, { fee: '1' }),
            close(5, { fee: '1' }),
            close(5, { fee: '1' }),
            close(5, { fee: '1' }),
        ];
        const traits = computePerpsTradingTraits(fills);

        expect(traits.winRate).toBe(0.8);
        expect(traits.realizedPnl).toBe(15);
    });

    test('gives no win rate for fewer than five closed trades', () => {
        const traits = computePerpsTradingTraits([close(10), close(10), close(10), close(10)]);

        expect(traits.closedTrades).toBe(4);
        expect(traits.winRate).toBeUndefined();
    });

    test('measures long bias on opened notional, flips included', () => {
        const traits = computePerpsTradingTraits([
            fill({ dir: 'Open Long', px: '100', sz: '6' }),
            fill({ dir: 'Short > Long', px: '100', sz: '1' }),
            fill({ dir: 'Open Short', px: '100', sz: '2' }),
            fill({ dir: 'Long > Short', px: '100', sz: '1' }),
            // Closing does not say which way the trader leans.
            close(0, { px: '100', sz: '50' }),
        ]);

        expect(traits.longShare).toBe(0.7);
    });

    test('lists the three most traded markets by notional share', () => {
        const traits = computePerpsTradingTraits([
            fill({ coin: 'BTC', px: '100', sz: '5' }),
            fill({ coin: 'ETH', px: '100', sz: '3' }),
            fill({ coin: 'xyz:TSLA', px: '100', sz: '1.5' }),
            fill({ coin: 'SOL', px: '100', sz: '0.5' }),
        ]);

        expect(traits.topCoins).toEqual([
            { coin: 'BTC', share: 0.5 },
            { coin: 'ETH', share: 0.3 },
            { coin: 'xyz:TSLA', share: 0.15 },
        ]);
    });

    test('ignores spot fills and reports the oldest perps fill', () => {
        const traits = computePerpsTradingTraits([
            fill({ time: 5_000 }),
            fill({ time: 2_000 }),
            fill({ coin: 'PURR/USDC', dir: 'Buy', time: 1 }),
            fill({ coin: '@107', dir: 'Sell', time: 1, closedPnl: '999' }),
        ]);

        expect(traits.fills).toBe(2);
        expect(traits.since).toBe(2_000);
        expect(traits.realizedPnl).toBe(0);
        expect(traits.topCoins).toEqual([{ coin: 'BTC', share: 1 }]);
    });

    test('has nothing to say about an account without perps fills', () => {
        expect(computePerpsTradingTraits([])).toEqual({
            fills: 0,
            since: undefined,
            closedTrades: 0,
            winRate: undefined,
            realizedPnl: 0,
            longShare: undefined,
            topCoins: [],
        });
    });
});

describe('groupPerpsFillsByOrder', () => {
    test('merges the pieces of one order and lists the newest orders first', () => {
        const trades = groupPerpsFillsByOrder(
            [
                close(-10, { coin: 'ETH', oid: 7, time: 100, px: '10', sz: '2', side: 'A' }),
                close(-5, { coin: 'ETH', oid: 7, time: 300, px: '10', sz: '1', side: 'A' }),
                fill({ coin: 'BTC', oid: 8, time: 200, px: '100', sz: '1' }),
                fill({ coin: 'PURR/USDC', dir: 'Buy', oid: 9, time: 900 }),
            ],
            10,
        );

        expect(trades).toEqual([
            {
                key: 'ETH:7:Close Long',
                coin: 'ETH',
                dir: 'Close Long',
                side: 'A',
                time: 300,
                value: 30,
                closedPnl: -15,
            },
            {
                key: 'BTC:8:Open Long',
                coin: 'BTC',
                dir: 'Open Long',
                side: 'B',
                time: 200,
                value: 100,
                closedPnl: null,
            },
        ]);
    });

    test('keeps a flip apart from the rest of its order and honors the limit', () => {
        const trades = groupPerpsFillsByOrder(
            [
                close(4, { oid: 1, time: 3 }),
                fill({ dir: 'Long > Short', oid: 1, time: 3, closedPnl: '1' }),
                fill({ oid: 2, time: 2 }),
                fill({ oid: 3, time: 1 }),
            ],
            3,
        );

        expect(trades.map(({ key }) => key)).toEqual(['BTC:1:Close Long', 'BTC:1:Long > Short', 'BTC:2:Open Long']);
    });
});
