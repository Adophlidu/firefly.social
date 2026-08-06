import { describe, expect, it } from 'vitest';

import { sortPerpsOrdersNewestFirst, sortPerpsPositionsNewestFirst } from '#/components/Perps/perpsAccountOrdering.js';

describe('perps account ordering', () => {
    it('sorts orders from every DEX by newest timestamp', () => {
        const orders = [
            { coin: 'BTC', timestamp: 100 },
            { coin: 'xyz:XYZ100', timestamp: 300 },
            { coin: 'ETH', timestamp: 200 },
        ];

        expect(sortPerpsOrdersNewestFirst(orders).map((order) => order.coin)).toEqual(['xyz:XYZ100', 'ETH', 'BTC']);
        expect(orders.map((order) => order.coin)).toEqual(['BTC', 'xyz:XYZ100', 'ETH']);
    });

    it('sorts positions by their latest fill activity', () => {
        const positions = [
            { position: { coin: 'BTC' } },
            { position: { coin: 'xyz:XYZ100' } },
            { position: { coin: 'ETH' } },
        ];
        const fills = [
            { coin: 'BTC', time: 100 },
            { coin: 'xyz:XYZ100', time: 200 },
            { coin: 'BTC', time: 300 },
        ];

        expect(sortPerpsPositionsNewestFirst(positions, fills).map(({ position }) => position.coin)).toEqual([
            'BTC',
            'xyz:XYZ100',
            'ETH',
        ]);
    });

    it('keeps positions without fill activity in stable order at the end', () => {
        const positions = [{ position: { coin: 'BTC' } }, { position: { coin: 'ETH' } }, { position: { coin: 'SOL' } }];

        expect(
            sortPerpsPositionsNewestFirst(positions, [{ coin: 'SOL', time: 100 }]).map(({ position }) => position.coin),
        ).toEqual(['SOL', 'BTC', 'ETH']);
    });
});
