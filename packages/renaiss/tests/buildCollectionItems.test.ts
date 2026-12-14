import { describe, expect, test } from 'vitest';

import { buildCollectionItems, toCollectionCard } from '#/buildCollectionItems.js';
import type { BuybackOffer, RenaissOwnedCard } from '#/types.js';

function offer(tokenId: string, cardName: string, bbbv: string | null, extra?: Partial<BuybackOffer>): BuybackOffer {
    return {
        packId: 'pack',
        vendingMachineAddress: '0xvm',
        buybackAuthorization: { buybackIds: [tokenId], token: '0xusdt', amount: '1' },
        buybackAmountInUsdt: '1',
        buybackBaseValueInUsd: bbbv,
        tokenId,
        cardName,
        setName: null,
        cardNumber: null,
        tier: null,
        frontImageUrl: null,
        ...extra,
    };
}

function card(tokenId: string, name: string | null, bbbv: string | null): RenaissOwnedCard {
    return { tokenId, name, buybackBaseValueInUsd: bbbv };
}

describe('toCollectionCard', () => {
    test('maps an owned card, falling back to the pokemon name', () => {
        expect(
            toCollectionCard({ tokenId: '1', name: null, pokemonName: 'Pikachu', setName: 'Base', tier: 'S' }),
        ).toEqual({
            tokenId: '1',
            name: 'Pikachu',
            setName: 'Base',
            frontImageUrl: null,
            backImageUrl: null,
            buybackBaseValueInUsd: null,
            tier: 'S',
        });
    });

    test('maps an offer and turns an empty card name into null', () => {
        expect(toCollectionCard(offer('2', '', '500', { setName: 'Jungle', tier: 'A' }))).toMatchObject({
            tokenId: '2',
            name: null,
            setName: 'Jungle',
            buybackBaseValueInUsd: '500',
            tier: 'A',
        });
    });

    test('maps a v2 offer without any card fields', () => {
        const v2: BuybackOffer = {
            packId: 'pack',
            vendingMachineAddress: '0xvm',
            buybackAuthorization: { buybackIds: ['0xb'], token: '0xusdt', amount: '1' },
            buybackAmountInUsdt: '1',
            tokenId: '3',
            packSlug: 'pandora-48',
        };
        expect(toCollectionCard(v2)).toEqual({
            tokenId: '3',
            name: null,
            setName: null,
            frontImageUrl: null,
            backImageUrl: null,
            buybackBaseValueInUsd: null,
            tier: null,
        });
        expect(buildCollectionItems([], [v2]).map((item) => item.card.name)).toEqual([null]);
    });

    test('maps an enriched v2 offer from `name` and `imageUrl`', () => {
        const enriched: BuybackOffer = {
            packId: 'pack',
            vendingMachineAddress: '0xvm',
            buybackAuthorization: { buybackIds: ['0xb'], token: '0xusdt', amount: '1' },
            buybackAmountInUsdt: '1',
            tokenId: '3',
            name: 'Art Rare #091 Wigglytuff',
            tier: 'C',
            imageUrl: 'https://example.com/card.png',
            packSlug: 'pandora-48',
            packName: 'PANDORA 48',
        };
        expect(toCollectionCard(enriched)).toMatchObject({
            name: 'Art Rare #091 Wigglytuff',
            frontImageUrl: 'https://example.com/card.png',
            tier: 'C',
        });
        // `cardName` / `frontImageUrl` win when both are present.
        expect(
            toCollectionCard({ ...enriched, cardName: 'Card name', frontImageUrl: 'https://example.com/front.png' }),
        ).toMatchObject({ name: 'Card name', frontImageUrl: 'https://example.com/front.png' });
    });
});

describe('buildCollectionItems', () => {
    test('lists offers first, then owned cards, each by BBBV desc then name A-Z', () => {
        const items = buildCollectionItems(
            [card('1', 'Zubat', '900'), card('2', 'abra', '5000'), card('3', 'Mew', null), card('4', 'Eevee', '5000')],
            [offer('10', 'Onix', '100'), offer('11', 'Charizard', '190000')],
        );

        expect(items.map((item) => item.card.name)).toEqual(['Charizard', 'Onix', 'abra', 'Eevee', 'Zubat', 'Mew']);
        expect(items.map((item) => item.offer !== null)).toEqual([true, true, false, false, false, false]);
    });

    test('dedupes by tokenId: an offer wins over the owned copy and the first duplicate is kept', () => {
        const items = buildCollectionItems(
            [card('1', 'Owned copy', '100'), card('2', 'Pikachu', '200'), card('2', 'Pikachu again', '200')],
            [offer('1', 'Offered', '100'), offer('1', 'Offered twice', '100', { checkoutId: 'other' })],
        );

        expect(items.map((item) => item.card.name)).toEqual(['Offered', 'Pikachu']);
    });

    test('keys offers by their offer key and cards by tokenId', () => {
        const items = buildCollectionItems(
            [card('2', 'Owned', '1')],
            [offer('1', 'Offered', '1', { checkoutId: 'c1' })],
        );

        expect(items.map((item) => item.key)).toEqual(['offer-c1', 'card-2']);
    });

    test('returns an empty list for no input', () => {
        expect(buildCollectionItems([], [])).toEqual([]);
    });
});
