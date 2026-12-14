import { describe, expect, it } from 'vitest';

import {
    getCardsExplorerTxUrl,
    toCardsHistoryPackLookup,
    toCardsHistoryRow,
} from '#/components/Cards/toCardsHistoryRow.js';

import { activityFixture, usdt } from './fixtures.js';

describe('toCardsHistoryRow', () => {
    it('maps a pack spend to a Gacha row with the pack name and a debit', () => {
        expect(toCardsHistoryRow(activityFixture())).toEqual({
            key: '0xabc-0',
            kind: 'gacha',
            imageUrl: 'https://example.com/109.png',
            cardName: '#109 Timburr',
            seriesName: null,
            packName: 'PANDORA 28',
            amount: { sign: -1, text: '-$28' },
            time: 1_760_000_000_000,
            txHash: '0xabc',
            funding: null,
        });
    });

    it('names the pack of a v2 gacha row from the catalog and shows the card from its collectibles', () => {
        const packs = toCardsHistoryPackLookup([
            {
                name: 'PANDORA 48',
                onChainPackId: '0xABC',
                packBannerVideoUrl: null,
                gachaMachineVideoUrl: 'https://cdn.test/packs/pandora-48/machine.mp4',
                gachaRippingPackAnimationVideoUrl: null,
            },
        ]);
        const activity = activityFixture({
            ordinal: null,
            packId: '0xabc',
            totalAmount: usdt(28),
            priceInUsdt: null,
            item: null,
            card: null,
            collectibles: [{ tokenId: '11', name: 'Pikachu', frontImageUrl: 'https://example.com/11.png' }],
        });

        expect(toCardsHistoryRow(activity, packs)).toMatchObject({
            key: '0xabc-11',
            kind: 'gacha',
            imageUrl: 'https://example.com/11.png',
            cardName: 'Pikachu',
            packName: 'PANDORA 48',
            amount: { sign: -1, text: '-$28' },
        });
        // Without a card, the pack image stands in; without the catalog, the row names no pack.
        expect(toCardsHistoryRow({ ...activity, collectibles: null }, packs)).toMatchObject({
            imageUrl: 'https://cdn.test/packs/pandora-48/pack%20rotate.gif',
            cardName: null,
        });
        expect(toCardsHistoryRow(activity)).toMatchObject({ packName: null });
    });

    it('maps a v2 buyback row to a credit with the card from its collectibles', () => {
        const row = toCardsHistoryRow(
            activityFixture({
                type: 'gacha-v3-buyback',
                ordinal: null,
                buybackIds: ['0xb1'],
                priceInUsdt: '21600000000000000000',
                item: null,
                card: null,
                collectibles: [{ tokenId: '11', name: 'Pikachu', subtitle: 'Dark Phantasma • 2022' }],
            }),
        );
        expect(row).toMatchObject({
            key: '0xabc-0xb1',
            kind: 'buyback',
            cardName: 'Pikachu',
            seriesName: 'Dark Phantasma • 2022',
            packName: null,
            amount: { sign: 1, text: '+$21.6' },
        });
    });

    it('names the card, not the pack the v2 buyback row carries in item', () => {
        const row = toCardsHistoryRow(
            activityFixture({
                type: 'gacha-v3-buyback',
                ordinal: null,
                buybackIds: ['0xb2'],
                card: null,
                item: { tokenId: 'pack', name: 'PANDORA 28', imageUrl: 'https://example.com/pack.png' },
                collectibles: [
                    {
                        tokenId: '12',
                        name: 'Pikachu',
                        subtitle: 'Dark Phantasma • 2022',
                        frontImageUrl: 'https://example.com/pikachu.png',
                    },
                ],
            }),
        );
        expect(row).toMatchObject({
            kind: 'buyback',
            cardName: 'Pikachu',
            imageUrl: 'https://example.com/pikachu.png',
            packName: null,
        });
    });

    it('splits a graded slab name into the series and the short card name', () => {
        const row = toCardsHistoryRow(
            activityFixture({
                type: 'gacha-v3-pull',
                ordinal: null,
                card: null,
                item: null,
                collectibles: [
                    {
                        tokenId: '13',
                        name: 'PSA 8 NM-MT 2025 Pokémon Japanese SV11B-Black Bolt #94 Karrablast',
                        subtitle: 'Pokémon Japanese SV11B-Black Bolt • 2025',
                    },
                ],
            }),
        );
        expect(row).toMatchObject({
            kind: 'gacha',
            seriesName: 'PSA 8 NM-MT 2025 Pokémon Japanese SV11B-Black Bolt',
            cardName: '#94 Karrablast',
        });
    });

    it('maps a buyback to a credit read from totalAmount when there is no price', () => {
        const row = toCardsHistoryRow(
            activityFixture({ type: 'gacha-v3-buyback', priceInUsdt: null, totalAmount: usdt(47), item: null }),
        );
        expect(row).toMatchObject({ kind: 'buyback', packName: null, amount: { sign: 1, text: '+$47' } });
    });

    it('maps a settlement to a Pull row without an amount, falling back to the item image and name', () => {
        const row = toCardsHistoryRow(
            activityFixture({
                type: 'pull',
                card: null,
                item: { tokenId: '109', name: '#109 Timburr', imageUrl: 'https://example.com/item.png' },
            }),
        );
        expect(row).toMatchObject({
            kind: 'pull',
            imageUrl: 'https://example.com/item.png',
            cardName: '#109 Timburr',
            amount: null,
        });
    });

    it('carries the card set as the series when the activity has one', () => {
        const fixture = activityFixture();
        const row = toCardsHistoryRow(
            activityFixture({ card: fixture.card ? { ...fixture.card, setName: 'Art Rare' } : null }),
        );
        expect(row).toMatchObject({ cardName: '#109 Timburr', seriesName: 'Art Rare' });
    });

    it('skips the types the History tab does not show', () => {
        expect(toCardsHistoryRow(activityFixture({ type: 'sell' }))).toBeNull();
        expect(toCardsHistoryRow(activityFixture({ type: 'something-new' }))).toBeNull();
    });

    it('drops an unusable timestamp and a missing hash', () => {
        expect(toCardsHistoryRow(activityFixture({ timestamp: 'oops', txHash: '' }))).toMatchObject({
            time: null,
            txHash: null,
            funding: null,
        });
    });
});

describe('toCardsHistoryRow — funding', () => {
    const ME = '0x00000000000000000000000000000000000000Aa';
    const funding = (type: 'deposit' | 'withdraw', detail: Record<string, unknown> = {}) =>
        activityFixture({
            type,
            txHash: '0xfund',
            ordinal: null,
            amount: usdt(25),
            priceInUsdt: null,
            totalAmount: null,
            depositWithdraw: {
                tx_type: type,
                target_address: ME.toLowerCase(),
                amount: usdt(25),
                chain_id: 56,
                log_index: 257,
                ...detail,
            },
        });

    it('maps a deposit from the Tokens account to a credit without a card', () => {
        expect(toCardsHistoryRow(funding('deposit'), undefined, ME)).toEqual({
            key: '0xfund-deposit-257',
            kind: 'deposit',
            imageUrl: null,
            cardName: null,
            seriesName: null,
            packName: null,
            amount: { sign: 1, text: '+$25' },
            time: 1_760_000_000_000,
            txHash: '0xfund',
            funding: { counterparty: null, targetChainName: null },
        });
    });

    it('maps a bridged withdrawal to a debit naming its address and destination chain', () => {
        const row = toCardsHistoryRow(
            funding('withdraw', {
                target_address: '0xbeef00000000000000000000000000000000beef',
                target_chain_id: 42161,
            }),
            undefined,
            ME,
        );
        expect(row?.amount).toEqual({ sign: -1, text: '-$25' });
        expect(row?.funding).toEqual({
            counterparty: '0xbeef00000000000000000000000000000000beef',
            targetChainName: expect.stringMatching(/Arbitrum/),
        });
    });

    it('keeps the target chain out of a withdrawal on the account chain', () => {
        expect(toCardsHistoryRow(funding('withdraw', { target_chain_id: 56 }), undefined, ME)?.funding).toEqual({
            counterparty: null,
            targetChainName: null,
        });
    });
});

describe('getCardsExplorerTxUrl', () => {
    it('uses the wallet explorer table for a known chain', () => {
        expect(getCardsExplorerTxUrl('0xabc', 56, 'https://ignored.example')).toBe('https://bscscan.com/tx/0xabc');
    });

    it('falls back to the origin of the funding explorer', () => {
        expect(getCardsExplorerTxUrl('0xabc', 97, 'https://testnet.bscscan.com/address/0xsafe')).toBe(
            'https://testnet.bscscan.com/tx/0xabc',
        );
    });

    it('gives no link without a hash or an explorer', () => {
        expect(getCardsExplorerTxUrl(null, 56, 'https://bscscan.com')).toBeNull();
        expect(getCardsExplorerTxUrl('0xabc', 97, null)).toBeNull();
        expect(getCardsExplorerTxUrl('0xabc', 97, 'not a url')).toBeNull();
    });
});
