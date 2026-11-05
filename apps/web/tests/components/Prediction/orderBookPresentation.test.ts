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
        expect(buildPolymarketOrderBookPresentation([], [], 0.1)).toEqual({ asks: [], bids: [], farOrderCount: 0 });
    });

    it('hides extreme orders far from the best price and leaves the depth to the near levels', () => {
        const asks = [
            { price: 0.999, size: 10000 },
            { price: 0.74, size: 2 },
            { price: 0.73, size: 1 },
        ];
        const bids = [
            { price: 0.72, size: 1 },
            { price: 0.001, size: 5000 },
        ];

        const shown = buildPolymarketOrderBookPresentation(asks, bids, 0.1);
        expect(shown.farOrderCount).toBe(2);
        expect(shown.asks.map((item) => item.price)).toEqual([0.999, 0.74, 0.73]);

        const hidden = buildPolymarketOrderBookPresentation(asks, bids, 0.1, { hideFarOrders: true });
        expect(hidden.farOrderCount).toBe(2);
        expect(hidden.asks.map((item) => item.price)).toEqual([0.74, 0.73]);
        expect(hidden.bids.map((item) => item.price)).toEqual([0.72]);
        expect(hidden.asks[0]!.ratio).toBe(1);
    });

    it('keeps extreme orders near the best price, as in a market about to resolve', () => {
        const book = buildPolymarketOrderBookPresentation(
            [
                { price: 0.999, size: 100 },
                { price: 0.995, size: 50 },
            ],
            [
                { price: 0.99, size: 20 },
                { price: 0.98, size: 10 },
            ],
            0.1,
            { hideFarOrders: true },
        );

        expect(book.farOrderCount).toBe(0);
        expect(book.asks.map((item) => item.price)).toEqual([0.999, 0.995]);
        expect(book.bids.map((item) => item.price)).toEqual([0.99, 0.98]);
    });
});
