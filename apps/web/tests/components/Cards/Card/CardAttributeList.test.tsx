/// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';

import { CardAttributeList, formatCardType } from '#/components/Cards/Card/CardAttributeList.js';

const collectible = {
    type: 'POKEMON',
    pokemonName: 'Steelix',
    gradingCompany: 'PSA',
    grade: '8 NM-MT',
    setName: 'Pokemon Japanese M1l-Mega Brave',
    year: 2025,
    cardNumber: '73',
    attributes: [
        { trait: 'Serial', value: 'PSA142678014' },
        { trait: 'Language', value: 'Japanese' },
        { trait: 'Holo Pattern', value: 'Cosmos' },
        { trait: 'Variation', value: '' },
    ],
};

function readRows() {
    return screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent]);
}

afterEach(cleanup);

describe('CardAttributeList', () => {
    test('renders the known rows in the design order, then the other attributes', () => {
        render(<CardAttributeList collectible={collectible} />);

        expect(screen.getByText('Card Details')).toBeTruthy();
        expect(readRows()).toEqual([
            ['Type', 'POKEMON'],
            ['Language', 'Japanese'],
            ['Character Name', 'Steelix'],
            ['Grader', 'PSA'],
            ['Grade', '8 NM-MT'],
            ['Set', 'Pokemon Japanese M1l-Mega Brave'],
            ['Year', '2025'],
            ['Serial', 'PSA142678014'],
            ['Card Number', '73'],
            ['Holo Pattern', 'Cosmos'],
        ]);
    });

    test('skips empty values', () => {
        render(
            <CardAttributeList
                collectible={{
                    ...collectible,
                    pokemonName: null,
                    gradingCompany: '  ',
                    year: null,
                    cardNumber: null,
                    attributes: [{ trait: 'Variation', value: '1st Edition' }],
                }}
            />,
        );

        expect(readRows()).toEqual([
            ['Type', 'POKEMON'],
            ['Grade', '8 NM-MT'],
            ['Set', 'Pokemon Japanese M1l-Mega Brave'],
            ['Variation', '1st Edition'],
        ]);
    });

    test('reads v2 attributes (`trait_type`) and skips an attribute without a trait name', () => {
        render(
            <CardAttributeList
                collectible={{
                    ...collectible,
                    attributes: [
                        { trait_type: 'Language', value: 'English' },
                        { trait_type: 'Holo Pattern', value: 'Cosmos' },
                        { value: 'orphan' },
                    ],
                }}
            />,
        );

        expect(readRows()).toEqual([
            ['Type', 'POKEMON'],
            ['Language', 'English'],
            ['Character Name', 'Steelix'],
            ['Grader', 'PSA'],
            ['Grade', '8 NM-MT'],
            ['Set', 'Pokemon Japanese M1l-Mega Brave'],
            ['Year', '2025'],
            ['Card Number', '73'],
            ['Holo Pattern', 'Cosmos'],
        ]);
    });

    test('renders nothing without any value', () => {
        const { container } = render(
            <CardAttributeList
                collectible={{
                    type: '',
                    pokemonName: null,
                    gradingCompany: null,
                    grade: null,
                    setName: null,
                    year: null,
                    cardNumber: null,
                    attributes: [],
                }}
            />,
        );
        expect(container.innerHTML).toBe('');
    });

    test('reads the card read, which names its traits under `key` and sends no top-level fields', () => {
        render(
            <CardAttributeList
                collectible={{
                    type: 'POKEMON',
                    pokemonName: null,
                    gradingCompany: null,
                    grade: null,
                    setName: null,
                    year: null,
                    cardNumber: null,
                    attributes: [
                        { key: 'Grader', value: 'PSA' },
                        { key: 'Grade', value: '8 NM-MT' },
                        { key: 'Cert Number', value: 'PSA145865920' },
                        { key: 'Year', value: '2023' },
                        { key: 'Set', value: 'Pokémon Japanese SV1S-Scarlet ex' },
                        { key: 'Card Number', value: '90' },
                        { key: 'Character', value: 'Starly' },
                        { key: 'Language', value: 'Japanese' },
                    ],
                }}
            />,
        );

        expect(readRows()).toEqual([
            ['Type', 'POKEMON'],
            ['Language', 'Japanese'],
            ['Character Name', 'Starly'],
            ['Grader', 'PSA'],
            ['Grade', '8 NM-MT'],
            ['Set', 'Pokémon Japanese SV1S-Scarlet ex'],
            ['Year', '2023'],
            ['Serial', 'PSA145865920'],
            ['Card Number', '90'],
        ]);
    });

    test('upper-cases the card type', () => {
        expect(formatCardType('POKEMON')).toBe('POKEMON');
        expect(formatCardType('one_piece')).toBe('ONE PIECE');
        expect(formatCardType(null)).toBe('');
    });
});
