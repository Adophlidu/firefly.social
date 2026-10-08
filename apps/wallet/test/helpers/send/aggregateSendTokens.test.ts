import { NetworkType } from '@dimensiondev/enums';
import { describe, expect, it } from 'vitest';

import { aggregateSendTokens } from '#/helpers/send/aggregateSendTokens.js';
import type { Token } from '#/providers/types/Transfer.js';

function token(overrides: Partial<Pick<Token, 'chainId' | 'symbol' | 'name' | 'amount' | 'usdValue'>>): Token {
    return {
        chainId: 1,
        balance: '0',
        usdValue: 0,
        networkType: NetworkType.Ethereum,
        amount: 0,
        chain: '',
        decimals: 18,
        displaySymbol: null,
        id: '0x0',
        isCore: false,
        isVerified: false,
        isWallet: false,
        logoUrl: '',
        name: '',
        optimizedSymbol: '',
        price: 0,
        price24hChange: 0,
        protocolId: '',
        rawAmount: '0',
        rawAmountHexStr: '0x0',
        symbol: '',
        timeAt: 0,
        ...overrides,
    };
}

describe('aggregateSendTokens', () => {
    it('merges per-chain variants into one row per symbol, first occurrence wins', () => {
        const rows = aggregateSendTokens([
            token({ chainId: 1, symbol: 'USDC', name: 'USD Coin' }),
            token({ chainId: 8453, symbol: 'USDC', name: 'USD Coin (variant)' }),
            token({ chainId: 1, symbol: 'ETH', name: 'Ethereum' }),
        ]);
        expect(rows).toHaveLength(2);
        expect(rows.find((row) => row.symbol === 'USDC')).toMatchObject({
            name: 'USD Coin',
            variants: [expect.objectContaining({ chainId: 1 }), expect.objectContaining({ chainId: 8453 })],
        });
    });

    it('sums holdings across variants and sorts by usd value', () => {
        const rows = aggregateSendTokens([
            token({ symbol: 'ETH', amount: 1, usdValue: 10 }),
            token({ chainId: 8453, symbol: 'ETH', amount: 2, usdValue: 20 }),
            token({ symbol: 'POL', amount: 5, usdValue: 100 }),
        ]);
        expect(rows.map((row) => row.symbol)).toEqual(['POL', 'ETH']);
        expect(rows[1]).toMatchObject({ amount: 3, usdValue: 30 });
    });

    it('keeps EVM and Solana variants of a symbol apart', () => {
        const rows = aggregateSendTokens([
            token({ chainId: 1, symbol: 'USDC' }),
            token({ chainId: 1399811149, symbol: 'USDC', networkType: NetworkType.Solana }),
        ]);
        expect(rows).toHaveLength(2);
        expect(rows.map((row) => row.networkType).sort()).toEqual(['ethereum', 'solana']);
    });
});
