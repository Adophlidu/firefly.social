import { describe, expect, test } from 'vitest';

import {
    getCardsHistoryAmount,
    getCardsHistoryCard,
    getCardsHistoryKind,
    getCardsHistoryRowKey,
} from '#/getCardsHistoryKind.js';

describe('getCardsHistoryKind', () => {
    test.each([
        ['gacha-v3-pull', 'gacha'],
        ['gacha-v3-buyback', 'buyback'],
        ['buyback', 'buyback'],
        ['perp-buyback', 'buyback'],
        ['gacha-v3-release-token', 'pull'],
        ['pull', 'pull'],
        ['perp-pull', 'pull'],
        ['mint', 'pull'],
        ['deposit', 'deposit'],
        ['withdraw', 'withdraw'],
        ['buy', null],
        ['sell', null],
        ['something-new', null],
    ])('%s → %s', (type, kind) => {
        expect(getCardsHistoryKind({ type })).toBe(kind);
    });
});

describe('getCardsHistoryAmount', () => {
    test('a Gacha row spends priceInUsdt', () => {
        const amount = getCardsHistoryAmount({
            type: 'gacha-v3-pull',
            priceInUsdt: '28000000000000000000',
            totalAmount: '1',
        });
        expect(amount?.sign).toBe(-1);
        expect(amount?.usd.toFixed()).toBe('28');
    });

    test('a Buy Back row credits totalAmount when there is no priceInUsdt', () => {
        const amount = getCardsHistoryAmount({
            type: 'gacha-v3-buyback',
            priceInUsdt: null,
            totalAmount: '47500000000000000000',
        });
        expect(amount?.sign).toBe(1);
        expect(amount?.usd.toFixed()).toBe('47.5');
    });

    test('Pull rows, hidden types and rows without an amount have none', () => {
        expect(getCardsHistoryAmount({ type: 'pull', priceInUsdt: '1000' })).toBeNull();
        expect(getCardsHistoryAmount({ type: 'buy', priceInUsdt: '1000' })).toBeNull();
        expect(getCardsHistoryAmount({ type: 'buyback' })).toBeNull();
        expect(getCardsHistoryAmount({ type: 'buyback', priceInUsdt: 'n/a' })).toBeNull();
    });
});

describe('getCardsHistoryAmount — funding', () => {
    const units = (usd: number) => (BigInt(Math.round(usd * 1000)) * 10n ** 15n).toString();

    test('a Deposit credits and a Withdraw debits their amount', () => {
        expect(getCardsHistoryAmount({ type: 'deposit', amount: units(24.975) })).toMatchObject({ sign: 1 });
        expect(getCardsHistoryAmount({ type: 'deposit', amount: units(24.975) })?.usd.toFixed()).toBe('24.975');
        expect(getCardsHistoryAmount({ type: 'withdraw', amount: units(5.1) })).toMatchObject({ sign: -1 });
    });

    test('a funding row without an amount has none', () => {
        expect(getCardsHistoryAmount({ type: 'deposit', amount: null })).toBeNull();
    });
});

describe('getCardsHistoryRowKey', () => {
    test('keys a funding row by its log, apart from a buyback row of the same hash', () => {
        const deposit = {
            type: 'deposit',
            txHash: '0xa',
            depositWithdraw: { tx_type: 'deposit', target_address: '0x1', amount: '1', chain_id: 56, log_index: 7 },
        };
        expect(getCardsHistoryRowKey(deposit)).toBe('0xa-deposit-7');
        expect(getCardsHistoryRowKey({ type: 'gacha-v3-buyback', txHash: '0xa', buybackIds: ['1'] })).toBe('0xa-1');
    });

    test('keys a row by its hash and ordinal', () => {
        expect(getCardsHistoryRowKey({ txHash: '0xa', ordinal: '2' })).toBe('0xa-2');
    });

    test('tells the rows of one transaction apart by the card when the feed sends no ordinal', () => {
        expect(getCardsHistoryRowKey({ txHash: '0xa', ordinal: null, nftTokenId: '11' })).toBe('0xa-11');
        expect(getCardsHistoryRowKey({ txHash: '0xa', releaseTokenId: '0xr' })).toBe('0xa-0xr');
        expect(getCardsHistoryRowKey({ txHash: '0xa', buybackIds: ['0xb1', '0xb2'] })).toBe('0xa-0xb1,0xb2');
        expect(getCardsHistoryRowKey({ txHash: '0xa', collectibles: [{ tokenId: '7' }, { tokenId: '8' }] })).toBe(
            '0xa-7,8',
        );
        expect(getCardsHistoryRowKey({ txHash: '0xa' })).toBe('0xa-');
    });
});

describe('getCardsHistoryCard', () => {
    test('prefers the card, then the first collectible, then the item', () => {
        const collectibles = [{ name: 'Collectible', frontImageUrl: 'c.png', subtitle: 'Set C' }];
        expect(
            getCardsHistoryCard({
                card: { name: 'Card', frontImageUrl: 'card.png', setName: 'Set' } as never,
                item: { tokenId: '1', name: 'Item', imageUrl: 'item.png' },
                collectibles,
            }),
        ).toEqual({ name: 'Card', imageUrl: 'card.png', setName: 'Set' });
        // A v2 buyback row names the pack in `item`, the card in `collectibles`.
        expect(
            getCardsHistoryCard({ item: { tokenId: '1', title: 'Item', imageUrl: 'item.png' }, collectibles }),
        ).toEqual({ name: 'Collectible', imageUrl: 'c.png', setName: 'Set C' });
        expect(getCardsHistoryCard({ item: { tokenId: '1', title: 'Item', imageUrl: 'item.png' } })).toEqual({
            name: 'Item',
            imageUrl: 'item.png',
            setName: null,
        });
        expect(getCardsHistoryCard({ card: { name: '' } as never, item: null, collectibles })).toEqual({
            name: 'Collectible',
            imageUrl: 'c.png',
            setName: 'Set C',
        });
    });

    test('is empty for a row without a card', () => {
        expect(getCardsHistoryCard({})).toEqual({ name: null, imageUrl: null, setName: null });
    });
});
