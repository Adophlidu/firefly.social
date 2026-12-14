import { describe, expect, test } from 'vitest';

import { createCardsQueryKeys } from '#/queryKeys.js';

describe('createCardsQueryKeys', () => {
    test('scopes every key by network', () => {
        const mainnet = createCardsQueryKeys('mainnet');
        const testnet = createCardsQueryKeys('testnet');

        expect(mainnet.all).toEqual(['cards', 'mainnet']);
        expect(testnet.all).toEqual(['cards', 'testnet']);
        expect(testnet.packs()).toEqual(['cards', 'testnet', 'packs', 'all']);
        expect(testnet.packContents('pokemon-28', 'S')).toEqual([
            'cards',
            'testnet',
            'pack',
            'pokemon-28',
            'contents',
            'S',
        ]);
        expect(testnet.pullHistory('pokemon-28')).toEqual(['cards', 'testnet', 'pack', 'pokemon-28', 'pull-history']);
        expect(testnet.card('7')).toEqual(['cards', 'testnet', 'card', '7']);
    });

    test('lower-cases addresses and keeps a slot for a missing Safe', () => {
        const keys = createCardsQueryKeys('mainnet');

        expect(keys.funding('0xABC')).toEqual(['cards', 'mainnet', 'funding', '0xabc']);
        expect(keys.offers()).toEqual(['cards', 'mainnet', 'offers', null]);
        expect(keys.myCards('0xAbC')).toEqual(['cards', 'mainnet', 'my-cards', '0xabc']);
        expect(keys.activities('0xA')).toEqual(['cards', 'mainnet', 'activities', '0xa']);
        expect(keys.user('0xDEF')).toEqual(['cards', 'mainnet', 'user', '0xdef']);
    });

    test('labels the account key by profile', () => {
        const keys = createCardsQueryKeys('mainnet');

        expect(keys.account(42)).toEqual(['cards', 'mainnet', 'account', '42']);
        expect(keys.account()).toEqual(['cards', 'mainnet', 'account', 'anonymous']);
    });

    test("offersAll is the prefix of every account's offers key", () => {
        const keys = createCardsQueryKeys('testnet');
        expect(keys.offersAll()).toEqual(['cards', 'testnet', 'offers']);
        expect(keys.offers('0xABC').slice(0, 3)).toEqual(keys.offersAll());
    });
});
