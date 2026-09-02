import { describe, expect, it } from 'vitest';

import { parseTokenLogoUrl } from '#/priceChartFetch.js';
import {
    isPriceSeriesUp,
    parseMarketChartPrices,
    parsePriceChartPayload,
    type PriceRecord,
    priceSeriesChangePercent,
} from '#/priceChartSeries.js';

const up: PriceRecord[] = [
    { date: 1, value: 100 },
    { date: 2, value: 110 },
];
const down: PriceRecord[] = [
    { date: 1, value: 100 },
    { date: 2, value: 90 },
];

describe('isPriceSeriesUp', () => {
    it('returns undefined for an empty series', () => {
        expect(isPriceSeriesUp([])).toBeUndefined();
    });

    it('is true when the last point is above the first', () => {
        expect(isPriceSeriesUp(up)).toBe(true);
    });

    it('is false when the last point is at or below the first', () => {
        expect(isPriceSeriesUp(down)).toBe(false);
        expect(isPriceSeriesUp([{ date: 1, value: 100 }])).toBe(false);
    });

    it('uses the hovered point when provided', () => {
        expect(isPriceSeriesUp(up, { date: 2, value: 90 })).toBe(false);
    });
});

describe('priceSeriesChangePercent', () => {
    it('returns the percent move from first to last', () => {
        expect(priceSeriesChangePercent(up)).toBe(10);
        expect(priceSeriesChangePercent(down)).toBe(-10);
    });
});

describe('parseMarketChartPrices', () => {
    it('maps [timestamp, price] pairs and drops junk', () => {
        expect(
            parseMarketChartPrices([
                [1, 10],
                ['x', 2],
                [3, 12],
            ]),
        ).toEqual([
            { date: 1, value: 10 },
            { date: 3, value: 12 },
        ]);
    });

    it('duplicates a single point so the line has a span', () => {
        expect(parseMarketChartPrices([[100, 42]])).toEqual([
            { date: 99, value: 42 },
            { date: 100, value: 42 },
        ]);
    });
});

describe('parsePriceChartPayload', () => {
    it('reads ticker, CoinGecko id, and range', () => {
        expect(parsePriceChartPayload({ ticker: 'ETH', id: 'ethereum', range: '7d' })).toEqual({
            ticker: 'ETH',
            id: 'ethereum',
            range: '7d',
        });
    });

    it('defaults range and rejects a bad id', () => {
        expect(parsePriceChartPayload({ ticker: 'ETH', id: 'ethereum' })?.range).toBe('7d');
        expect(parsePriceChartPayload({ ticker: 'ETH', id: 'ETH' })).toBeNull();
    });
});

describe('parseTokenLogoUrl', () => {
    it('prefers small, then thumb, then large', () => {
        expect(
            parseTokenLogoUrl({
                small: 'https://coin-images.coingecko.com/coins/images/1/small/bitcoin.png',
                thumb: 'https://coin-images.coingecko.com/coins/images/1/thumb/bitcoin.png',
                large: 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png',
            }),
        ).toBe('https://coin-images.coingecko.com/coins/images/1/small/bitcoin.png');
        expect(parseTokenLogoUrl({ large: 'https://example.com/btc.png' })).toBe('https://example.com/btc.png');
    });

    it('returns undefined for junk', () => {
        expect(parseTokenLogoUrl(undefined)).toBeUndefined();
        expect(parseTokenLogoUrl({ small: '' })).toBeUndefined();
    });
});
