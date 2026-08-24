import { TokenPlatformType } from '@dimensiondev/enums';
import type { TokenWithMarket } from '@dimensiondev/workers-token';
import { describe, expect, test } from 'vitest';

import { normalizeTokenSearchKeyword, resolveTokenSearchGroups } from '#/helpers/resolveTokenSearchGroups.js';
import type { RWAToken } from '#/providers/types/Firefly.js';

const stockAddress = '0x1111111111111111111111111111111111111111';

function createToken(overrides: Partial<TokenWithMarket>): TokenWithMarket {
    return {
        api_symbol: 'ETH',
        id: 'ethereum',
        largeLogo: '',
        name: 'Ethereum',
        symbol: 'ETH',
        thumbnail: '',
        ...overrides,
    };
}

function createRWAToken(overrides: Partial<RWAToken> = {}): RWAToken {
    return {
        id: 1,
        chain_index: '56',
        chain_id: 56,
        token_contract_address: stockAddress,
        token_symbol: 'AAPL',
        token_name: 'Apple Tokenized Stock',
        stock_code: 'AAPL',
        decimal: '18',
        ...overrides,
    };
}

describe('normalizeTokenSearchKeyword', () => {
    test('strips leading dollar signs before searching', () => {
        expect(normalizeTokenSearchKeyword('  $$AAPL  ')).toBe('AAPL');
    });
});

describe('resolveTokenSearchGroups', () => {
    test('removes stock results and deduplicates matching RWA contracts', () => {
        const groups = resolveTokenSearchGroups(
            [
                createToken({
                    id: stockAddress,
                    chainId: 56,
                    address: stockAddress.toUpperCase().replace('0X', '0x'),
                    platform_type: TokenPlatformType.Dex,
                }),
                createToken({ id: 'apple-stock', is_stock: true, platform_type: TokenPlatformType.Cex }),
            ],
            [createRWAToken(), createRWAToken({ id: 2 })],
        );

        expect(groups.rwa).toHaveLength(1);
        expect(groups.coins).toEqual([]);
        expect(groups.dex).toEqual([]);
    });

    test('routes regular CEX and address results into Coins and Dex', () => {
        const coin = createToken({ platform_type: TokenPlatformType.Cex });
        const dex = createToken({
            id: '0x2222222222222222222222222222222222222222',
            chainId: 1,
            address: '0x2222222222222222222222222222222222222222',
            platform_type: undefined,
        });

        const groups = resolveTokenSearchGroups([coin, dex], []);

        expect(groups.coins).toEqual([coin]);
        expect(groups.dex).toEqual([dex]);
    });

    test('deduplicates the Solana 101 and 501 chain aliases', () => {
        const solanaAddress = 'So11111111111111111111111111111111111111112';
        const groups = resolveTokenSearchGroups(
            [
                createToken({
                    id: solanaAddress,
                    chainId: 501,
                    address: solanaAddress,
                    platform_type: TokenPlatformType.Dex,
                }),
            ],
            [
                createRWAToken({
                    chain_index: '501',
                    chain_id: 101,
                    token_contract_address: solanaAddress,
                }),
            ],
        );

        expect(groups.rwa).toHaveLength(1);
        expect(groups.dex).toEqual([]);
    });
});
