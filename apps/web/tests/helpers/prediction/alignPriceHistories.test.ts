import { describe, expect, it } from 'vitest';

import { alignPriceHistories } from '#/helpers/prediction/alignPriceHistories.js';

describe('alignPriceHistories', () => {
    it('sorts and deduplicates timestamps without changing the input histories', () => {
        const series = [
            {
                id: 'a',
                history: [
                    { time: 30, price: 0.3 },
                    { time: 10, price: 0.1 },
                    { time: 10, price: 0.2 },
                ],
            },
            {
                id: 'b',
                history: [
                    { time: 10, price: 0.5 },
                    { time: 20, price: 0.6 },
                ],
            },
        ];
        const original = structuredClone(series);

        expect(alignPriceHistories(series)).toEqual([
            { time: 10, a: 0.2, b: 0.5 },
            { time: 20, a: 0.2, b: 0.6 },
            { time: 30, a: 0.3, b: 0.6 },
        ]);
        expect(series).toEqual(original);
    });

    it('does not introduce prices before the first observation, even for a one-point series', () => {
        expect(
            alignPriceHistories([
                {
                    id: 'old',
                    history: [
                        { time: 10, price: 0.1 },
                        { time: 30, price: 0.3 },
                    ],
                },
                { id: 'new', history: [{ time: 20, price: 0.9 }] },
            ]),
        ).toEqual([
            { time: 10, old: 0.1 },
            { time: 20, old: 0.1, new: 0.9 },
            { time: 30, old: 0.3, new: 0.9 },
        ]);
    });

    it('omits non-finite API values while retaining legitimate zero prices', () => {
        expect(
            alignPriceHistories([
                {
                    id: 'a',
                    history: [
                        { time: 10, price: 0 },
                        { time: 20, price: Number.NaN },
                        { time: Number.NaN, price: 0.5 },
                        { time: 30, price: Number.POSITIVE_INFINITY },
                    ],
                },
            ]),
        ).toEqual([{ time: 10, a: 0 }]);
    });

    it('returns no chart rows for empty histories', () => {
        expect(alignPriceHistories([])).toEqual([]);
        expect(alignPriceHistories([{ id: 'empty', history: [] }])).toEqual([]);
    });
});
