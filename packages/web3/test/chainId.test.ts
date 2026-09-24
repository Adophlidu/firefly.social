import { describe, expect, it } from 'vitest';

import { isFreeGasSupportedChain } from '#/chains/isFreeGasSupportedChain.js';
import { isSameSolanaChainId } from '#/chains/isSameSolanaChainId.js';
import { isSolanaChain } from '#/chains/isSolanaChain.js';
import { isTrackedChain } from '#/chains/isTrackedChain.js';
import { normalizeSolChainId } from '#/chains/normalizeSolChainId.js';
import { parseChainId } from '#/chains/parseChainId.js';
import { parseEthereumChainId } from '#/chains/parseEthereumChainId.js';
import { parseSolanaChainId } from '#/chains/parseSolanaChainId.js';
import { resolveDebankChainId } from '#/chains/resolveDebankChainId.js';

describe('parseChainId', () => {
    it('parses EVM chain ids from numbers and strings', () => {
        expect(parseEthereumChainId(1)).toBe(1);
        expect(parseEthereumChainId('8453')).toBe(8453);
        expect(parseChainId('42161')).toBe(42161);
    });

    it('parses Solana chain ids', () => {
        expect(parseSolanaChainId(101)).toBe(101);
        expect(parseSolanaChainId('103')).toBe(103);
        expect(parseChainId(101)).toBe(101);
        expect(parseEthereumChainId(101)).toBeNull();
    });

    it.each([undefined, 0, '', '0', 'abc', 999_999_999])('returns null for %j', (chainId) => {
        expect(parseChainId(chainId)).toBeNull();
    });
});

describe('Solana chain ids', () => {
    it('treats 101 and 501 as Solana mainnet', () => {
        expect(isSolanaChain(101)).toBe(true);
        expect(isSolanaChain(501)).toBe(true);
        expect(isSolanaChain(1)).toBe(false);
        expect(isSolanaChain(null)).toBe(false);
    });

    it('normalizes 101 to the backend id 501', () => {
        expect(normalizeSolChainId(101)).toBe(501);
        expect(normalizeSolChainId(501)).toBe(501);
        expect(normalizeSolChainId(1)).toBe(1);
    });

    it('compares chain ids across both Solana ids', () => {
        expect(isSameSolanaChainId(101, 501)).toBe(true);
        expect(isSameSolanaChainId(1, 1)).toBe(true);
        expect(isSameSolanaChainId(1, 501)).toBe(false);
        expect(isSameSolanaChainId(undefined, 501)).toBe(false);
    });
});

describe('chain allowlists', () => {
    it('knows which chains support free gas', () => {
        expect(isFreeGasSupportedChain(1)).toBe(true);
        expect(isFreeGasSupportedChain(56)).toBe(true);
        expect(isFreeGasSupportedChain(324)).toBe(false);
    });

    it('knows which chains are tracked', () => {
        expect(isTrackedChain(8453)).toBe(true);
        expect(isTrackedChain(101)).toBe(true);
        expect(isTrackedChain(324)).toBe(false);
        expect(isTrackedChain(undefined)).toBe(false);
    });

    it('maps Debank slugs to chain ids', () => {
        expect(resolveDebankChainId('eth')).toBe(1);
        expect(resolveDebankChainId('matic')).toBe(137);
        expect(resolveDebankChainId('hood')).toBe(4663);
        expect(resolveDebankChainId('unknown')).toBeUndefined();
    });
});
