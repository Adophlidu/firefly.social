import { describe, expect, it } from 'vitest';

import {
    createSwapTokenIdentityKey,
    isSameSwapChain,
    isSameSwapToken,
    isStockPairNetworkMismatch,
    isStockSwap,
    resolveSwapRoute,
} from '../../src/helpers/swap/swapPairPolicy.js';

describe('swapPairPolicy', () => {
    it('treats the supported Solana aliases as the same chain', () => {
        expect(isSameSwapChain(101, 501)).toBe(true);
        expect(createSwapTokenIdentityKey({ chainId: 101, address: 'So111' })).toBe('501:So111');
        expect(isSameSwapToken({ chainId: 101, address: 'So111' }, { chainId: 501, address: 'So111' })).toBe(true);
    });

    it('preserves case-sensitive Solana addresses in identity keys and comparisons', () => {
        const first = { chainId: 101, address: 'SoAbC123' };
        const second = { chainId: 501, address: 'SoaBc123' };

        expect(createSwapTokenIdentityKey(first)).toBe('501:SoAbC123');
        expect(createSwapTokenIdentityKey(second)).toBe('501:SoaBc123');
        expect(isSameSwapToken(first, second)).toBe(false);
    });

    it('keeps the same contract on different EVM chains as distinct assets', () => {
        const ethereum = { chainId: 1, address: '0x1234' };
        const bnb = { chainId: 56, address: '0x1234' };

        expect(isSameSwapToken(ethereum, bnb)).toBe(false);
        expect(createSwapTokenIdentityKey(ethereum)).not.toBe(createSwapTokenIdentityKey(bnb));
    });

    it('matches EVM addresses without depending on casing', () => {
        expect(isSameSwapToken({ chainId: 1, address: '0xAbCd' }, { chainId: 1, address: '0xabcd' })).toBe(true);
        expect(createSwapTokenIdentityKey({ chainId: 1, address: '0xAbCd' })).toBe('1:0xabcd');
        expect(
            isSameSwapToken(
                { chainId: 1, address: '0x0000000000000000000000000000000000000000' },
                { chainId: 1, address: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee' },
            ),
        ).toBe(true);
    });

    it('routes a pair through stock swap when either side is a stock token', () => {
        const crypto = { chainId: 1, address: '0x1' };
        const stock = { chainId: 1, address: '0x2', isStockToken: true };

        expect(isStockSwap(stock, crypto)).toBe(true);
        expect(isStockSwap(crypto, stock)).toBe(true);
        expect(isStockSwap(crypto, crypto)).toBe(false);
    });

    it('rejects cross-network stock pairs while allowing same-network pairs', () => {
        const stock = { chainId: 1, address: '0x1', isStockToken: true };

        expect(isStockPairNetworkMismatch(stock, { chainId: 56, address: '0x2' })).toBe(true);
        expect(isStockPairNetworkMismatch(stock, { chainId: 1, address: '0x2' })).toBe(false);
        expect(
            isStockPairNetworkMismatch(
                { chainId: 101, address: 'stock', isStockToken: true },
                { chainId: 501, address: 'crypto' },
            ),
        ).toBe(false);
    });

    it('resolves stock before the existing aggregator and cross-chain routes', () => {
        expect(
            resolveSwapRoute(
                { chainId: 1, address: '0xstock', isStockToken: true },
                { chainId: 1, address: '0xcrypto' },
            ),
        ).toBe('stock');
        expect(
            resolveSwapRoute(
                { chainId: 1, address: '0xstock', isStockToken: true },
                { chainId: 56, address: '0xcrypto' },
            ),
        ).toBe('unsupported-stock');
        expect(resolveSwapRoute({ chainId: 1, address: '0xa' }, { chainId: 1, address: '0xb' })).toBe('cross-chain');
        expect(resolveSwapRoute({ chainId: 101, address: 'a' }, { chainId: 501, address: 'b' })).toBe('aggregator');
    });
});
