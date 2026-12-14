import { describe, expect, test } from 'vitest';

import { sortCardsByBbbv } from '#/sortCardsByBbbv.js';

describe('sortCardsByBbbv', () => {
    test('sorts by BBBV descending, then name A-Z, cards without BBBV last', () => {
        const cards = [
            { name: 'Pikachu', buybackBaseValueInUsd: '2000' },
            { name: 'eevee', buybackBaseValueInUsd: '2000' },
            { name: 'Mew', buybackBaseValueInUsd: null },
            { name: 'Charizard', buybackBaseValueInUsd: '190000' },
            { name: 'Abra', buybackBaseValueInUsd: undefined },
            // Numeric, not lexicographic: 900 < 2000.
            { name: 'Zubat', buybackBaseValueInUsd: '900' },
        ];

        expect(sortCardsByBbbv(cards).map((card) => card.name)).toEqual([
            'Charizard',
            'eevee',
            'Pikachu',
            'Zubat',
            'Abra',
            'Mew',
        ]);
    });

    test('keeps input order for full ties and does not mutate the input', () => {
        const first = { name: 'Same', buybackBaseValueInUsd: '100', id: 1 };
        const second = { name: 'Same', buybackBaseValueInUsd: '100', id: 2 };
        const input = [first, second];

        expect(sortCardsByBbbv(input)).toEqual([first, second]);
        expect(input).toEqual([first, second]);
    });

    test('accepts custom accessors', () => {
        const offers = [
            { cardName: 'B', bbbv: '1' },
            { cardName: 'A', bbbv: '5' },
        ];

        expect(
            sortCardsByBbbv(offers, { getBbbv: (offer) => offer.bbbv, getName: (offer) => offer.cardName }).map(
                (offer) => offer.cardName,
            ),
        ).toEqual(['A', 'B']);
    });
});
