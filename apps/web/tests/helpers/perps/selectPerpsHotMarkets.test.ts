import { describe, expect, test } from 'vitest';

import {
    computePerpsTradeSurge,
    type PerpsHotMarketStats,
    type PerpsTradeCandle,
    pickPerpsSurgeCandidates,
    selectPerpsHotMarkets,
} from '#/helpers/perps/selectPerpsHotMarkets.js';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
// 12:07, so the 12:00 candle is still being filled.
const NOW = Date.UTC(2026, 10, 23, 12, 7);
const LAST_COMPLETE_CANDLE = Date.UTC(2026, 10, 23, 11, 45);

function stats(coin: string, overrides: Partial<PerpsHotMarketStats> = {}): PerpsHotMarketStats {
    return { coin, volume: 10_000_000, changeRatio: 0.01, funding: 0.0000125, ...overrides };
}

/** 15-minute candles going back from the last complete one: `recent` trades in each of the last 4, `baseline` in each of the 96 before. */
function candles(recent: number, baseline: number): PerpsTradeCandle[] {
    return Array.from({ length: 100 }, (_, index) => ({
        t: LAST_COMPLETE_CANDLE - index * 15 * MINUTE,
        n: index < 4 ? recent : baseline,
    }));
}

describe('computePerpsTradeSurge', () => {
    test('compares the last complete hour with the hourly average of the day before it', () => {
        // 4 x 300 = 1200 trades in the last hour against 4 x 100 = 400 an hour before.
        expect(computePerpsTradeSurge(candles(300, 100), NOW)).toBe(3);
    });

    test('leaves out the candle that is still being filled', () => {
        const withOpenCandle = [{ t: LAST_COMPLETE_CANDLE + 15 * MINUTE, n: 99_999 }, ...candles(300, 100)];
        expect(computePerpsTradeSurge(withOpenCandle, NOW)).toBe(3);
    });

    test('counts a missing candle as no trades', () => {
        const withGap = candles(300, 100).filter(({ t }) => t !== LAST_COMPLETE_CANDLE);
        expect(computePerpsTradeSurge(withGap, NOW)).toBe(2.25);
    });

    test('ignores candles older than the baseline day', () => {
        const withOlder = [...candles(300, 100), { t: LAST_COMPLETE_CANDLE - 26 * HOUR, n: 99_999 }];
        expect(computePerpsTradeSurge(withOlder, NOW)).toBe(3);
    });

    test('gives no surge for a market too quiet to compare with', () => {
        // 4 x 20 = 80 trades an hour is under the 100 an hour floor.
        expect(computePerpsTradeSurge(candles(500, 20), NOW)).toBeUndefined();
        expect(computePerpsTradeSurge([], NOW)).toBeUndefined();
    });
});

describe('pickPerpsSurgeCandidates', () => {
    test('takes the most traded markets and the biggest movers, each once', () => {
        const markets = [
            ...Array.from({ length: 25 }, (_, index) => stats(`V${index}`, { volume: 1_000_000_000 - index })),
            stats('MOVER', { volume: 2_000_000, changeRatio: -0.4 }),
        ];
        const candidates = pickPerpsSurgeCandidates(markets);

        expect(candidates.slice(0, 20)).toEqual(Array.from({ length: 20 }, (_, index) => `V${index}`));
        expect(candidates).toContain('MOVER');
        expect(new Set(candidates).size).toBe(candidates.length);
        expect(candidates.length).toBeLessThanOrEqual(30);
    });

    test('skips thin markets and markets without usable numbers', () => {
        const candidates = pickPerpsSurgeCandidates([
            stats('THIN', { volume: 999_999, changeRatio: 0.9 }),
            stats('NO_PRICE', { changeRatio: Number.NaN }),
            stats('NO_VOLUME', { volume: Number.NaN }),
            stats('OK'),
        ]);
        expect(candidates).toEqual(['OK']);
    });
});

describe('selectPerpsHotMarkets', () => {
    test('orders by reason: trade surges, moves, funding, then volume', () => {
        const markets = [
            stats('BTC', { volume: 3_000_000_000 }),
            stats('ETH', { volume: 2_000_000_000 }),
            stats('SURGE', { volume: 5_000_000 }),
            stats('PUMP', { changeRatio: 0.2 }),
            stats('DUMP', { changeRatio: -0.3 }),
            stats('CROWDED', { funding: -0.0005 }),
        ];
        const result = selectPerpsHotMarkets(markets, new Map([['SURGE', 3.2]]));

        expect(result).toEqual([
            { coin: 'SURGE', reason: 'trades', surge: 3.2 },
            { coin: 'DUMP', reason: 'move' },
            { coin: 'PUMP', reason: 'move' },
            { coin: 'CROWDED', reason: 'funding' },
            { coin: 'BTC', reason: 'volume' },
            { coin: 'ETH', reason: 'volume' },
        ]);
    });

    test('lists a market once, under the first reason it qualifies for', () => {
        const markets = [stats('HYPE', { changeRatio: 0.3, funding: 0.001, volume: 9_000_000_000 })];
        expect(selectPerpsHotMarkets(markets, new Map([['HYPE', 5]]))).toEqual([
            { coin: 'HYPE', reason: 'trades', surge: 5 },
        ]);
    });

    test('lists an asset once when several dexes carry it, and rounds the surge', () => {
        const markets = [
            stats('xyz:UNITREE', { changeRatio: 0.3 }),
            stats('para:UNITREE', { changeRatio: 0.29 }),
            stats('BTC'),
        ];
        expect(selectPerpsHotMarkets(markets, new Map([['BTC', 2.8716]]))).toEqual([
            { coin: 'BTC', reason: 'trades', surge: 2.9 },
            { coin: 'xyz:UNITREE', reason: 'move' },
        ]);
    });

    test('caps each reason and the whole list', () => {
        const markets = [
            ...Array.from({ length: 5 }, (_, index) => stats(`S${index}`)),
            ...Array.from({ length: 5 }, (_, index) => stats(`M${index}`, { changeRatio: 0.1 + index / 100 })),
            ...Array.from({ length: 5 }, (_, index) => stats(`F${index}`, { funding: 0.001 + index / 1000 })),
            ...Array.from({ length: 5 }, (_, index) => stats(`V${index}`, { volume: 1_000_000_000 + index })),
        ];
        const surges = new Map(Array.from({ length: 5 }, (_, index) => [`S${index}`, 2 + index] as const));
        const result = selectPerpsHotMarkets(markets, surges);

        expect(result.map(({ coin }) => coin)).toEqual(['S4', 'S3', 'S2', 'M4', 'M3', 'M2', 'F4', 'F3']);
    });

    test('ignores a surge under 2x, a move under 5% and thin markets', () => {
        const markets = [
            stats('CALM', { changeRatio: 0.049 }),
            stats('THIN', { volume: 500_000, changeRatio: 0.8, funding: 0.01 }),
        ];
        const surges = new Map([
            ['CALM', 1.9],
            ['THIN', 9],
        ]);
        expect(selectPerpsHotMarkets(markets, surges)).toEqual([{ coin: 'CALM', reason: 'volume' }]);
    });
});
