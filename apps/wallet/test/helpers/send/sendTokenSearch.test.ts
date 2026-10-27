import { describe, expect, it } from 'vitest';

import { mergeSendTokenSearch, swapTokenToSendToken } from '#/helpers/send/sendTokenSearch.js';
import type { SwapToken } from '#/providers/swap/types.js';
import type { Token } from '#/providers/types/Transfer.js';

const ETH = { address: '0x0000000000000000000000000000000000000c01', chainId: 1, decimals: 18 } as SwapToken;

function whitelistRow(chainId: number, address: string): Token {
    return { chainId, id: address } as Token;
}

describe('swapTokenToSendToken', () => {
    it('maps an EVM search result to a send row', () => {
        expect(swapTokenToSendToken({ ...ETH, symbol: 'PEPE', name: 'Pepe', price: 0.00001 })).toMatchObject({
            id: ETH.address,
            chainId: 1,
            symbol: 'PEPE',
            networkType: 'ethereum',
            price: 0.00001,
        });
    });

    it('maps a Solana search result on chain 101', () => {
        const token = swapTokenToSendToken({
            address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
            chainId: 101,
            decimals: 6,
            symbol: 'USDC',
            name: 'USD Coin',
        });
        expect(token.networkType).toBe('solana');
        expect(token.balance).toBe('0');
        expect(token.price).toBe(0);
    });
});

describe('mergeSendTokenSearch', () => {
    it('keeps the recommendations first and drops duplicates by chain and address', () => {
        const recommended = [whitelistRow(137, '0xabc'), whitelistRow(101, 'EPjF')];
        const found = [
            whitelistRow(1, '0xdef'),
            whitelistRow(137, '0xABC'), // same token as a recommendation, case-insensitive
            whitelistRow(42161, '0x123'),
        ];

        const merged = mergeSendTokenSearch(recommended, found);

        expect(merged.map((token) => [token.chainId, token.id])).toEqual([
            [137, '0xabc'],
            [101, 'EPjF'],
            [1, '0xdef'],
            [42161, '0x123'],
        ]);
    });
});
