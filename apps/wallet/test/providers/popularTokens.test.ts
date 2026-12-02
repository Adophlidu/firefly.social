import { isAddress } from 'viem';
import { describe, expect, it } from 'vitest';

import { createSwapTokenIdentityKey } from '#/helpers/swap/swapPairPolicy.js';
import { SUPPORTED_SWAP_EVM_CHAIN_IDS } from '#/constants/ethereum.js';
import { getPopularSwapTokenRefs, pickPopularSwapTokens } from '#/providers/swap/popularTokens.js';
import type { SwapToken } from '#/providers/swap/types.js';

const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

function createToken(chainId: number, address: string, overrides: Partial<SwapToken> = {}): SwapToken {
    return { chainId, address, symbol: 'T', name: 'Token', decimals: 18, ...overrides };
}

describe('getPopularSwapTokenRefs', () => {
    it.each([...SUPPORTED_SWAP_EVM_CHAIN_IDS, 101, 501, null])('lists well-formed, unique tokens for %s', (chainId) => {
        const refs = getPopularSwapTokenRefs(chainId);

        expect(new Set(refs.map(createSwapTokenIdentityKey)).size).toBe(refs.length);
        for (const ref of refs) {
            if (ref.chainId === 501) expect(ref.address).toMatch(SOLANA_ADDRESS);
            // strict: a mixed-case address must carry a valid EIP-55 checksum
            else expect(isAddress(ref.address, { strict: true })).toBe(true);
        }
    });

    it('starts each chain with its native token', () => {
        expect(getPopularSwapTokenRefs(1)[0]).toEqual({
            chainId: 1,
            address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
        });
        expect(getPopularSwapTokenRefs(101)[0]).toEqual({ chainId: 501, address: '11111111111111111111111111111111' });
    });

    it('resolves both Solana chain ids to the same list', () => {
        expect(getPopularSwapTokenRefs(101)).toEqual(getPopularSwapTokenRefs(501));
    });

    it('mixes the largest chains when no chain is selected', () => {
        expect(new Set(getPopularSwapTokenRefs(null).map((ref) => ref.chainId))).toEqual(new Set([1, 501, 56]));
    });

    it('returns nothing for a chain without a curated list', () => {
        expect(getPopularSwapTokenRefs(81457)).toEqual([]);
    });
});

describe('pickPopularSwapTokens', () => {
    const refs = [
        { chainId: 1, address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48' },
        { chainId: 501, address: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' },
        { chainId: 1, address: '0xdAC17F958D2ee523a2206206994597C13D831ec7' },
    ];

    it('keeps the curated order and matches addresses case-insensitively across Solana chain ids', () => {
        const usdt = createToken(1, '0xdac17f958d2ee523a2206206994597c13d831ec7');
        const solanaUsdc = createToken(101, 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
        const usdc = createToken(1, '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');

        expect(pickPopularSwapTokens(refs, [usdt, solanaUsdc, usdc])).toEqual([usdc, solanaUsdc, usdt]);
    });

    it('drops tokens the endpoint did not return, tokens of another chain and stock tokens', () => {
        const usdcOnAnotherChain = createToken(56, '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
        const stock = createToken(1, '0xdac17f958d2ee523a2206206994597c13d831ec7', { isStockToken: true });

        expect(pickPopularSwapTokens(refs, [usdcOnAnotherChain, stock])).toEqual([]);
    });
});
