import { ETH_NATIVE_TOKEN_ADDRESS, SOL_NATIVE_TOKEN_ADDRESS } from '@dimensiondev/web3/constants';
import { describe, expect, test } from 'vitest';

import {
    getHiddenTokenKey,
    isTokenHolderSupportedChain,
    resolveTokenHideItems,
    resolveTokenHoldersTarget,
} from '#/helpers/resolveTokenHoldersTarget.js';

const USDT = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const MASK = '0x69af880b3f6f38fcd2b2b0f66560b5c1e0e03074';

describe('isTokenHolderSupportedChain', () => {
    test('accepts the backend allow-listed chains', () => {
        for (const chainId of [1, 137, 56, 42161, 10, 8453, 101]) {
            expect(isTokenHolderSupportedChain(chainId)).toBe(true);
        }
    });

    test('rejects other chains', () => {
        expect(isTokenHolderSupportedChain(43114)).toBe(false); // Avalanche
        expect(isTokenHolderSupportedChain(84532)).toBe(false); // Base sepolia
    });
});

describe('resolveTokenHoldersTarget', () => {
    test('explicit params win over the token fields', () => {
        expect(
            resolveTokenHoldersTarget({
                token: { id: 'tether', chainId: 1, address: USDT },
                chainId: 56,
                address: '0xabc',
            }),
        ).toEqual({ chainId: 56, address: '0xabc' });
    });

    test('falls back to the token chain/address', () => {
        expect(resolveTokenHoldersTarget({ token: { id: 'tether', chainId: 1, address: USDT } })).toEqual({
            chainId: 1,
            address: USDT,
        });
    });

    test('excludes the ETH native placeholder', () => {
        expect(resolveTokenHoldersTarget({ chainId: 1, address: ETH_NATIVE_TOKEN_ADDRESS })).toBeNull();
        expect(resolveTokenHoldersTarget({ chainId: 1, address: ETH_NATIVE_TOKEN_ADDRESS.toUpperCase() })).toBeNull();
    });

    test('keeps the Solana native mint', () => {
        expect(resolveTokenHoldersTarget({ chainId: 101, address: SOL_NATIVE_TOKEN_ADDRESS })).toEqual({
            chainId: 101,
            address: SOL_NATIVE_TOKEN_ADDRESS,
        });
    });

    test('excludes unsupported chains', () => {
        expect(resolveTokenHoldersTarget({ chainId: 43114, address: USDT })).toBeNull();
    });

    test('requires both chain and address', () => {
        expect(resolveTokenHoldersTarget({ chainId: 1 })).toBeNull();
        expect(resolveTokenHoldersTarget({ address: USDT })).toBeNull();
    });

    test('resolves null for a cex token with no contracts', () => {
        // cex payloads carry an address but no chainId
        expect(resolveTokenHoldersTarget({ token: { id: 'mask-network', address: MASK } })).toBeNull();
    });

    test('falls back to the first contract on a holder-supported chain', () => {
        expect(
            resolveTokenHoldersTarget({
                token: { id: 'mask-network', address: MASK },
                contracts: [
                    { chainId: 43114, address: USDT }, // unsupported chain — skipped
                    { chainId: 1, address: 'not-an-address' }, // invalid address — sorted last
                    { chainId: 56, address: MASK },
                ],
            }),
        ).toEqual({ chainId: 56, address: MASK });
    });

    test('prefers the contract matching the explicit chainId param', () => {
        expect(
            resolveTokenHoldersTarget({
                token: { id: 'tether' },
                chainId: 137,
                contracts: [
                    { chainId: 1, address: USDT },
                    { chainId: 137, address: MASK },
                ],
            }),
        ).toEqual({ chainId: 137, address: MASK });
    });

    test('keeps the Solana contract when it is the only supported one', () => {
        const solanaContract = { chainId: 101, address: 'So11111111111111111111111111111111111111112' };
        expect(
            resolveTokenHoldersTarget({
                token: { id: 'mask-network', address: MASK },
                contracts: [{ chainId: 43114, address: USDT }, solanaContract],
            }),
        ).toEqual(solanaContract);
    });
});

describe('resolveTokenHideItems', () => {
    test('emits one item per platform_info contract, keyed by coingecko id', () => {
        const items = resolveTokenHideItems({
            id: 'tether',
            name: 'Tether USD',
            symbol: 'USDT',
            platform_info: [
                { chain_name: 'ethereum', token_address: USDT, decimals: 6, swap: 1, chain_id: 1 },
                {
                    chain_name: 'binance-smart-chain',
                    token_address: '0x55d398326f99059fF775485246999027B3197955',
                    decimals: 18,
                    swap: 1,
                    chain_id: 56,
                },
            ],
        });
        expect(items).toEqual([
            { coin_id: 'tether', chain_id: 1, address: USDT, name: 'Tether USD', symbol: 'USDT' },
            {
                coin_id: 'tether',
                chain_id: 56,
                address: '0x55d398326f99059fF775485246999027B3197955',
                name: 'Tether USD',
                symbol: 'USDT',
            },
        ]);
    });

    test('uses the address as coin_id when the token has no id', () => {
        const items = resolveTokenHideItems({ id: null, name: 'Foo', symbol: 'FOO', chainId: 1, address: USDT });
        expect(items).toEqual([{ coin_id: USDT, chain_id: 1, address: USDT, name: 'Foo', symbol: 'FOO' }]);
    });

    test('falls back to a single resolved contract without platform_info', () => {
        const items = resolveTokenHideItems({ id: 'tether', name: 'Tether USD', symbol: 'USDT' }, 1, USDT);
        expect(items).toEqual([{ coin_id: 'tether', chain_id: 1, address: USDT, name: 'Tether USD', symbol: 'USDT' }]);
    });

    test('returns an empty list when nothing is resolvable', () => {
        expect(resolveTokenHideItems({ id: null, name: 'Foo', symbol: 'FOO' })).toEqual([]);
    });
});

describe('getHiddenTokenKey', () => {
    test('lowercases EVM addresses for stable comparisons', () => {
        expect(getHiddenTokenKey(1, USDT)).toBe(`1:${USDT.toLowerCase()}`);
    });

    test('preserves Solana address case and normalizes the 101 and 501 aliases', () => {
        const solanaMint = 'So11111111111111111111111111111111111111112';
        expect(getHiddenTokenKey(101, solanaMint)).toBe(`501:${solanaMint}`);
        expect(getHiddenTokenKey(501, solanaMint)).toBe(`501:${solanaMint}`);
        expect(getHiddenTokenKey(101, solanaMint.toLowerCase())).not.toBe(getHiddenTokenKey(101, solanaMint));
    });
});
