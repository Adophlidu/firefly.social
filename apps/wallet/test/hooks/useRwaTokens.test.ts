import { describe, expect, it, vi } from 'vitest';

import {
    fetchRwaTokenByIdentity,
    getOwnedRwaTokens,
    mergeRwaTokenBalances,
    normalizeRwaSearchKeyword,
    searchRwaTokensWithStockCandidates,
} from '#/hooks/swap/useRwaTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';

const stockToken: SwapToken = {
    address: 'So111',
    symbol: 'AAPLx',
    name: 'Apple Tokenized Stock',
    decimals: 8,
    chainId: 501,
    rwaChainId: 101,
    isStockToken: true,
    stockCode: 'AAPL',
    issuer: 'Issuer',
    price: 100,
};

describe('RWA token query helpers', () => {
    it('normalizes stock cash tags without altering the search value', () => {
        expect(normalizeRwaSearchKeyword('  $AAPL  ')).toBe('AAPL');
        expect(normalizeRwaSearchKeyword('$$  TSLA')).toBe('TSLA');
        expect(normalizeRwaSearchKeyword('Apple Inc.')).toBe('Apple Inc.');
    });

    it('merges balances across the Solana 101 and 501 aliases', () => {
        const result = mergeRwaTokenBalances(
            [stockToken],
            [
                {
                    ...stockToken,
                    chainId: 101,
                    balance: '2.5',
                    price: 90,
                },
            ],
        );

        expect(result[0]).toEqual(
            expect.objectContaining({
                chainId: 501,
                rwaChainId: 101,
                balance: '2.5',
                price: 100,
                usdValue: 250,
            }),
        );
    });

    it('does not merge case-distinct Solana token addresses', () => {
        const result = mergeRwaTokenBalances(
            [{ ...stockToken, address: 'SoAbC123' }],
            [{ ...stockToken, address: 'SoaBc123', chainId: 101, balance: '2.5' }],
        );

        expect(result[0]?.balance).toBeUndefined();
    });

    it('keeps only positive stock balances and enriches them with RWA metadata', () => {
        const balances: SwapToken[] = [
            { ...stockToken, chainId: 101, balance: '2' },
            { ...stockToken, address: 'SoZero', balance: '0' },
            { ...stockToken, address: 'SoCrypto', balance: '4', isStockToken: false },
        ];

        const result = getOwnedRwaTokens([stockToken], balances);

        expect(result).toHaveLength(1);
        expect(result[0]).toEqual(
            expect.objectContaining({ chainId: 501, balance: '2', stockCode: 'AAPL', issuer: 'Issuer' }),
        );
    });

    it('preserves a Solana Base58 address when restoring stock metadata by identity', async () => {
        const searchRwaTokens = vi.fn().mockResolvedValue([{ ...stockToken, address: 'SoAbC123', chainId: 501 }]);

        await expect(
            fetchRwaTokenByIdentity(101, ' SoAbC123 ', {
                swapEndpoint: { searchRwaTokens },
            }),
        ).resolves.toEqual(expect.objectContaining({ address: 'SoAbC123' }));
        expect(searchRwaTokens).toHaveBeenCalledWith({ query: 'SoAbC123', chainId: 501 }, { throwOnError: true });

        searchRwaTokens.mockResolvedValueOnce([{ ...stockToken, address: 'SoaBc123', chainId: 101 }]);
        await expect(
            fetchRwaTokenByIdentity(501, 'SoAbC123', {
                swapEndpoint: { searchRwaTokens },
            }),
        ).resolves.toBeNull();
    });

    it('resolves an Apple company-name candidate through the exact same-stock endpoint', async () => {
        const exactTokens = Array.from(
            { length: 9 },
            (_, index): SwapToken => ({
                ...stockToken,
                address: `0xapple-${index}`,
                chainId: index % 2 === 0 ? 1 : 56,
                rwaChainId: index % 2 === 0 ? 1 : 56,
            }),
        );
        const searchRwaTokens = vi.fn().mockResolvedValue([]);
        const searchTokenInfos = vi.fn().mockResolvedValue([
            {
                is_stock: true,
                chain_id: 1,
                contract_address: '0xapple-identity',
                name: 'Apple Inc.',
                symbol: 'AAPL',
            },
            {
                is_stock: true,
                chain_id: 56,
                contract_address: '0xapple-bnb',
                name: 'Apple Inc.',
                symbol: 'AAPL',
            },
            {
                is_stock: false,
                chain_id: 1,
                contract_address: '0xunrelated',
                name: 'Apple Meme',
                symbol: 'APPLE',
            },
        ]);
        const getSameStockTokens = vi.fn().mockResolvedValue(exactTokens);

        const result = await searchRwaTokensWithStockCandidates('Apple', undefined, {
            swapEndpoint: { searchRwaTokens, getSameStockTokens },
            fireflyEndpoint: { searchTokenInfos },
        });

        expect(result).toHaveLength(9);
        expect(searchRwaTokens).toHaveBeenCalledWith({ query: 'Apple', chainId: undefined }, { throwOnError: true });
        expect(searchTokenInfos).toHaveBeenCalledWith('Apple', true);
        expect(getSameStockTokens).toHaveBeenCalledTimes(1);
        expect(getSameStockTokens).toHaveBeenCalledWith(
            { chainId: 1, address: '0xapple-identity' },
            { throwOnError: true },
        );
    });

    it('bounds exact candidate lookups and surfaces candidate request failures', async () => {
        const searchRwaTokens = vi.fn().mockResolvedValue([]);
        const searchTokenInfos = vi.fn().mockResolvedValue(
            Array.from({ length: 6 }, (_, index) => ({
                is_stock: true,
                chain_id: 1,
                contract_address: `0xcandidate-${index}`,
                name: `Candidate ${index}`,
                symbol: `C${index}`,
            })),
        );
        const getSameStockTokens = vi.fn().mockRejectedValue(new Error('Related stocks unavailable'));

        await expect(
            searchRwaTokensWithStockCandidates('Candidate', undefined, {
                swapEndpoint: { searchRwaTokens, getSameStockTokens },
                fireflyEndpoint: { searchTokenInfos },
            }),
        ).rejects.toThrow('Related stocks unavailable');
        expect(getSameStockTokens).toHaveBeenCalledTimes(4);
    });

    it('keeps case-distinct Solana stock candidates separate while canonicalizing chain aliases', async () => {
        const searchRwaTokens = vi.fn().mockResolvedValue([]);
        const searchTokenInfos = vi.fn().mockResolvedValue([
            {
                is_stock: true,
                chain_id: 101,
                contract_address: 'SoAbC123',
                name: 'Stock A',
                symbol: 'A',
            },
            {
                is_stock: true,
                chain_id: 501,
                contract_address: 'SoaBc123',
                name: 'Stock B',
                symbol: 'B',
            },
        ]);
        const getSameStockTokens = vi.fn().mockResolvedValue([]);

        await searchRwaTokensWithStockCandidates('Stock', 501, {
            swapEndpoint: { searchRwaTokens, getSameStockTokens },
            fireflyEndpoint: { searchTokenInfos },
        });

        expect(getSameStockTokens).toHaveBeenNthCalledWith(
            1,
            { chainId: 501, address: 'SoAbC123' },
            { throwOnError: true },
        );
        expect(getSameStockTokens).toHaveBeenNthCalledWith(
            2,
            { chainId: 501, address: 'SoaBc123' },
            { throwOnError: true },
        );
    });
});
