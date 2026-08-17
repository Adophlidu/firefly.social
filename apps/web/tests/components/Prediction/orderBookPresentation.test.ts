import { describe, expect, it } from 'vitest';

import { buildPolymarketOrderBookPresentation } from '#/components/Prediction/PredictionMarketOrderBook/orderBookPresentation.js';

describe('Polymarket order book presentation', () => {
    it('accumulates ask and bid notionals from the best price outward', () => {
        const book = buildPolymarketOrderBookPresentation(
            [
                { price: 0.44, size: 2 },
                { price: 0.43, size: 3 },
                { price: 0.42, size: 1.5 },
            ],
            [
                { price: 0.35, size: 4 },
                { price: 0.36, size: 1.5 },
                { price: 0.37, size: 3 },
            ],
            0.1,
        );

        expect(book.asks.map((item) => item.total)).toEqual([2.8, 1.92, 0.63]);
        expect(book.bids.map((item) => item.total)).toEqual([1.11, 1.65, 3.05]);
        expect(book.asks.map((item) => item.ratio)).toEqual([1, 1.92 / 2.8, 0.63 / 2.8]);
        expect(book.bids.map((item) => item.ratio)).toEqual([1.11 / 3.05, 1.65 / 3.05, 1]);
    });

    it('aggregates sub-cent levels into side-aware one-cent buckets without losing liquidity', () => {
        const book = buildPolymarketOrderBookPresentation(
            [
                { price: 0.412, size: 2 },
                { price: 0.409, size: 3 },
                { price: 0.401, size: 5 },
            ],
            [
                { price: 0.391, size: 5 },
                { price: 0.399, size: 3 },
                { price: 0.402, size: 2 },
            ],
            1,
        );

        expect(book.asks.map(({ price, size }) => ({ price, size }))).toEqual([
            { price: 0.42, size: 2 },
            { price: 0.41, size: 8 },
        ]);
        expect(book.bids.map(({ price, size }) => ({ price, size }))).toEqual([
            { price: 0.4, size: 2 },
            { price: 0.39, size: 8 },
        ]);
        expect(book.asks.map((item) => item.total)).toEqual([4.056, 3.232]);
        expect(book.bids.map((item) => item.total)).toEqual([0.804, 3.956]);
        expect(book.asks.reduce((total, item) => total + item.size, 0)).toBe(10);
        expect(book.bids.reduce((total, item) => total + item.size, 0)).toBe(10);
    });

    it('handles empty sides', () => {
        expect(buildPolymarketOrderBookPresentation([], [], 0.1)).toEqual({ asks: [], bids: [] });
    });
});
