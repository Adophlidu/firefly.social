import { describe, expect, test } from 'vitest';

import {
    applyOfferCardDetails,
    getOfferCardDetailTokenIds,
    getOfferCardName,
    getOfferFrontImageUrl,
    mergeOfferCardDetail,
    needsOfferCardDetail,
} from '#/mergeOfferCardDetail.js';
import type { BuybackOffer } from '#/types.js';

/** A v2 offer: no card fields at all. */
const V2_OFFER: BuybackOffer = {
    packId: 'pack',
    cardPackId: 'pack',
    vendingMachineAddress: '0xvm',
    buybackAuthorization: { buybackIds: ['0xb'], token: '0xusdt', amount: '23332500000000000000' },
    buybackAmountInUsdt: '23332500000000000000',
    amountInUsdt: '23332500000000000000',
    expiresAt: '2026-10-14T05:46:35.000Z',
    tokenId: '66649568',
    settlementId: '0xb',
    packSlug: 'pandora-48',
    buybackPercentage: null,
};

const DETAIL = {
    name: '#109 Timburr',
    setName: 'Expedition',
    cardNumber: '109',
    frontImageUrl: 'https://example.com/front.png',
    backImageUrl: 'https://example.com/back.png',
};

describe('needsOfferCardDetail', () => {
    test('is true without a name or an image', () => {
        expect(needsOfferCardDetail(V2_OFFER)).toBe(true);
        expect(needsOfferCardDetail({ cardName: 'A', frontImageUrl: null })).toBe(true);
        expect(needsOfferCardDetail({ cardName: '', frontImageUrl: 'x' })).toBe(true);
    });

    test('is false when the offer has both', () => {
        expect(needsOfferCardDetail({ cardName: 'A', frontImageUrl: 'x' })).toBe(false);
    });

    test('is false for an offer the backend enriched with `name` and `imageUrl`', () => {
        expect(needsOfferCardDetail({ name: 'A', imageUrl: 'x' })).toBe(false);
        expect(needsOfferCardDetail({ name: 'A', frontImageUrl: 'x' })).toBe(false);
        expect(needsOfferCardDetail({ name: 'A' })).toBe(true);
    });
});

describe('getOfferCardName / getOfferFrontImageUrl', () => {
    test('prefer `cardName` / `frontImageUrl`, then `name` / `imageUrl`', () => {
        expect(getOfferCardName({ cardName: 'Card', name: 'Name' })).toBe('Card');
        expect(getOfferCardName({ cardName: '', name: 'Name' })).toBe('Name');
        expect(getOfferCardName({})).toBeNull();
        expect(getOfferFrontImageUrl({ frontImageUrl: 'front', imageUrl: 'image' })).toBe('front');
        expect(getOfferFrontImageUrl({ frontImageUrl: null, imageUrl: 'image' })).toBe('image');
        expect(getOfferFrontImageUrl({})).toBeNull();
    });
});

describe('mergeOfferCardDetail', () => {
    test('fills the missing card fields from the detail and keeps the offer fields', () => {
        expect(mergeOfferCardDetail(V2_OFFER, DETAIL)).toEqual({
            ...V2_OFFER,
            cardName: '#109 Timburr',
            setName: 'Expedition',
            cardNumber: '109',
            frontImageUrl: 'https://example.com/front.png',
            backImageUrl: 'https://example.com/back.png',
        });
    });

    test('keeps what the offer already has', () => {
        const offer = { ...V2_OFFER, cardName: 'Own name', frontImageUrl: 'https://example.com/own.png' };
        expect(mergeOfferCardDetail(offer, DETAIL)).toMatchObject({
            cardName: 'Own name',
            frontImageUrl: 'https://example.com/own.png',
            setName: 'Expedition',
        });
    });

    test('prefers the enriched `name` / `imageUrl` over the detail', () => {
        const offer = { ...V2_OFFER, name: 'Enriched', imageUrl: 'https://example.com/enriched.png' };
        expect(mergeOfferCardDetail(offer, DETAIL)).toMatchObject({
            cardName: 'Enriched',
            frontImageUrl: 'https://example.com/enriched.png',
        });
    });

    test('never touches the BBBV or the tier', () => {
        const merged = mergeOfferCardDetail(V2_OFFER, DETAIL);
        expect(merged.buybackBaseValueInUsd).toBeUndefined();
        expect(merged.tier).toBeUndefined();
    });

    test('returns the offer itself without a detail', () => {
        expect(mergeOfferCardDetail(V2_OFFER, null)).toBe(V2_OFFER);
        expect(mergeOfferCardDetail(V2_OFFER, undefined)).toBe(V2_OFFER);
    });
});

describe('getOfferCardDetailTokenIds', () => {
    test('lists each offer missing card fields once, in order', () => {
        const complete = { ...V2_OFFER, tokenId: '2', cardName: 'A', frontImageUrl: 'x' };
        const enriched = { ...V2_OFFER, tokenId: '4', name: 'B', imageUrl: 'y' };
        const other = { ...V2_OFFER, tokenId: '3' };
        expect(getOfferCardDetailTokenIds([V2_OFFER, complete, enriched, other, V2_OFFER])).toEqual(['66649568', '3']);
    });
});

describe('applyOfferCardDetails', () => {
    test('merges the loaded details and reports the pending ones', () => {
        const other = { ...V2_OFFER, tokenId: '3' };
        const result = applyOfferCardDetails(
            [V2_OFFER, other],
            ['66649568', '3'],
            [
                { detail: DETAIL, isPending: false },
                { detail: undefined, isPending: true },
            ],
        );
        expect(result.offers.map((offer) => offer.cardName ?? null)).toEqual(['#109 Timburr', null]);
        expect(result.offers[1]).toBe(other);
        expect([...result.pendingTokenIds]).toEqual(['3']);
    });

    test('keeps an offer whose detail failed without marking it pending', () => {
        const result = applyOfferCardDetails([V2_OFFER], ['66649568'], [{ detail: undefined, isPending: false }]);
        expect(result.offers).toEqual([V2_OFFER]);
        expect(result.pendingTokenIds.size).toBe(0);
    });
});
