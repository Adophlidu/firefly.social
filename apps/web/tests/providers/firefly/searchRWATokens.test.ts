import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
    findRWATokensByStockCandidates,
    getSameStockRWATokens,
    searchRWATokens,
} from '#/providers/firefly/endpoint/searchRWATokens.js';

const { fetch } = vi.hoisted(() => ({ fetch: vi.fn() }));

vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { fetch },
}));
vi.mock('#/settings/index.js', () => ({
    settings: { FIREFLY_ROOT_URL: 'https://firefly.example' },
}));

describe('searchRWATokens', () => {
    beforeEach(() => {
        fetch.mockReset();
    });

    test('returns indexed search results', async () => {
        fetch.mockResolvedValue({
            code: 0,
            data: {
                list: [
                    {
                        id: 1,
                        chain_id: 1,
                        token_contract_address: '0x1111111111111111111111111111111111111111',
                        token_symbol: 'AAPL',
                    },
                ],
            },
        });

        await expect(searchRWATokens('AAPL')).resolves.toHaveLength(1);
        expect(fetch).toHaveBeenCalledTimes(1);
        expect(new URL(fetch.mock.calls[0][0]).pathname).toBe('/v1/token/rwa/search');
    });

    test('loads the exact RWA family for a stock contract', async () => {
        fetch.mockResolvedValue({
            code: 0,
            data: {
                list: [
                    {
                        id: 1,
                        chain_id: 56,
                        token_contract_address: '0x1111111111111111111111111111111111111111',
                        token_symbol: 'AAPLB',
                        token_name: 'AAPLB',
                        stock_code: 'AAPL',
                    },
                ],
            },
        });

        await expect(getSameStockRWATokens(56, '0xabc')).resolves.toHaveLength(1);

        const url = new URL(fetch.mock.calls[0][0]);
        expect(url.pathname).toBe('/v1/token/rwa/tokens');
        expect(url.searchParams.get('chain_id')).toBe('56');
        expect(url.searchParams.get('address')).toBe('0xabc');
    });

    test('deduplicates stock candidates and stops after the first exact match', async () => {
        fetch.mockResolvedValue({
            code: 0,
            data: {
                list: [
                    {
                        id: 1,
                        chain_id: 56,
                        token_contract_address: '0x1111111111111111111111111111111111111111',
                        token_symbol: 'AAPLB',
                        stock_code: 'AAPL',
                    },
                ],
            },
        });

        const tokens = [
            {
                api_symbol: 'AAPL',
                id: 'apple-bsc',
                largeLogo: '',
                name: 'Apple Inc.',
                symbol: 'AAPL',
                thumbnail: '',
                is_stock: true,
                chainId: 56,
                address: '0x1111111111111111111111111111111111111111',
            },
            {
                api_symbol: 'AAPL',
                id: 'apple-bsc-duplicate',
                largeLogo: '',
                name: 'Apple Inc.',
                symbol: 'AAPL',
                thumbnail: '',
                is_stock: true,
                chainId: 56,
                address: '0x1111111111111111111111111111111111111111',
            },
            {
                api_symbol: 'AAPL',
                id: 'apple-ethereum',
                largeLogo: '',
                name: 'Apple Inc.',
                symbol: 'AAPL',
                thumbnail: '',
                is_stock: true,
                chainId: 1,
                address: '0x2222222222222222222222222222222222222222',
            },
        ];

        await expect(findRWATokensByStockCandidates(tokens)).resolves.toHaveLength(1);
        expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('bounds exact lookup attempts and normalizes the Solana chain ID', async () => {
        fetch.mockResolvedValue({ code: 0, data: { list: [] } });
        const tokens = Array.from({ length: 4 }, (_, index) => ({
            api_symbol: 'AAPL',
            id: `apple-${index}`,
            largeLogo: '',
            name: 'Apple Inc.',
            symbol: 'AAPL',
            thumbnail: '',
            is_stock: true,
            chainId: index === 0 ? 501 : index + 1,
            address: `0x${String(index + 1).padStart(40, '0')}`,
        }));

        await expect(findRWATokensByStockCandidates(tokens)).resolves.toEqual([]);
        expect(fetch).toHaveBeenCalledTimes(3);
        expect(new URL(fetch.mock.calls[0][0]).searchParams.get('chain_id')).toBe('101');
    });
});
