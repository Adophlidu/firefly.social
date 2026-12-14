import { describe, expect, test } from 'vitest';

import { getCardDisplayName, splitCardName } from '#/getCardDisplayName.js';

describe('getCardDisplayName', () => {
    test.each([
        ['Lost Origin #177 Rotom V', 'Lost Origin', '#177 Rotom V'],
        ['lost origin #177 Rotom V', 'Lost Origin', '#177 Rotom V'],
        ['Lost Origin#177 Rotom V', 'Lost Origin', '#177 Rotom V'],
        ['Lost Origin - Rotom V', 'Lost Origin', 'Rotom V'],
        ['Lost Origin: Rotom V', 'Lost Origin', 'Rotom V'],
        ['Lost Origin Rotom V', ' Lost Origin ', 'Rotom V'],
    ])('%s under %s -> %s', (name, setName, expected) => {
        expect(getCardDisplayName(name, setName)).toBe(expected);
    });

    test.each([
        ['Rotom V', 'Lost Origin'],
        ['Lost Originals #1 Pikachu', 'Lost Origin'],
        ['1st Edition #112 Feraligatr-Holo', 'PSA 10 Gem Mint 2001 Pokemon Japanese Expedition'],
        ['Lost Origin', 'Lost Origin'],
        ['Lost Origin - ', 'Lost Origin'],
        ['Lost Origin #177', null],
        ['Lost Origin #177', undefined],
        ['Lost Origin #177', ''],
    ])('%s under %s stays unchanged', (name, setName) => {
        expect(getCardDisplayName(name, setName)).toBe(name);
    });
});

describe('splitCardName', () => {
    test('uses the set the name starts with as the series', () => {
        expect(splitCardName('Lost Origin #177 Rotom V', 'Lost Origin')).toEqual({
            series: 'Lost Origin',
            title: '#177 Rotom V',
        });
    });

    test('splits a graded slab name before its last #', () => {
        expect(splitCardName('PSA 8 NM-MT 2023 Pokémon Japanese SV1S-Scarlet ex #90 Starly', null)).toEqual({
            series: 'PSA 8 NM-MT 2023 Pokémon Japanese SV1S-Scarlet ex',
            title: '#90 Starly',
        });
        // The activity feed's subtitle (`<set> • <year>`) is not a prefix; the name still splits.
        expect(
            splitCardName(
                'PSA 8 NM-MT 2025 Pokémon Japanese SV11B-Black Bolt #94 Karrablast',
                'Pokémon Japanese SV11B-Black Bolt • 2025',
            ),
        ).toEqual({
            series: 'PSA 8 NM-MT 2025 Pokémon Japanese SV11B-Black Bolt',
            title: '#94 Karrablast',
        });
        expect(splitCardName('BGS 9.5 2021 Pokemon #4 Charizard #2 Promo', '')).toEqual({
            series: 'BGS 9.5 2021 Pokemon #4 Charizard',
            title: '#2 Promo',
        });
    });

    test('keeps any other name whole, under the set when there is one', () => {
        expect(splitCardName('Holo #26 Raichu LV.X', 'PANDORA 28')).toEqual({
            series: 'PANDORA 28',
            title: 'Holo #26 Raichu LV.X',
        });
        expect(splitCardName('Rotom V', null)).toEqual({ series: null, title: 'Rotom V' });
        expect(splitCardName('PSA 10 Gem Mint Pikachu', null)).toEqual({
            series: null,
            title: 'PSA 10 Gem Mint Pikachu',
        });
    });
});
