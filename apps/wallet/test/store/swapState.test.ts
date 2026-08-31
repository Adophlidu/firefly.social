import { createStore } from 'jotai';
import { beforeEach, describe, expect, it } from 'vitest';

import {
    fromAddressAtom,
    fromAmountAtom,
    fromChainIdAtom,
    fromStockTokenAtom,
    fromTokenKindAtom,
    isCrossChainAtom,
    setFromTokenAtom,
    setToTokenAtom,
    swapTokensAtom,
    toAddressAtom,
    toChainIdAtom,
    toStockTokenAtom,
    toTokenKindAtom,
} from '../../src/store/swap/swapState.js';

const stockToken = {
    address: '0xstock',
    symbol: 'STOCK',
    name: 'Stock',
    decimals: 18,
    chainId: 56,
    isStockToken: true,
};

describe('swapState stock pair policy', () => {
    const store = createStore();

    beforeEach(() => {
        store.set(fromAddressAtom, '0xfrom');
        store.set(toAddressAtom, '0xto');
        store.set(fromChainIdAtom, 1);
        store.set(toChainIdAtom, 1);
        store.set(fromStockTokenAtom, null);
        store.set(toStockTokenAtom, null);
        store.set(fromTokenKindAtom, 'crypto');
        store.set(toTokenKindAtom, 'crypto');
        store.set(fromAmountAtom, '1');
    });

    it('moves the opposite side to the selected stock network', () => {
        store.set(setFromTokenAtom, { address: stockToken.address, chainId: stockToken.chainId, token: stockToken });

        expect(store.get(fromStockTokenAtom)).toEqual(stockToken);
        expect(store.get(fromTokenKindAtom)).toBe('stock');
        expect(store.get(toChainIdAtom)).toBe(56);
        expect(store.get(toStockTokenAtom)).toBeNull();
        expect(store.get(isCrossChainAtom)).toBe(false);
    });

    it('rejects an off-network crypto receive token when the pay token is stock', () => {
        store.set(fromAddressAtom, stockToken.address);
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(fromStockTokenAtom, stockToken);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toAddressAtom, '0xcrypto-56');
        store.set(toChainIdAtom, stockToken.chainId);

        store.set(setToTokenAtom, {
            address: '0xcrypto',
            chainId: 1,
            token: { address: '0xcrypto', symbol: 'ETH', name: 'Ether', decimals: 18, chainId: 1 },
        });

        expect(store.get(fromChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromStockTokenAtom)).toEqual(stockToken);
        expect(store.get(fromTokenKindAtom)).toBe('stock');
        expect(store.get(toAddressAtom)).toBe('0xcrypto-56');
        expect(store.get(toChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('rejects an off-network crypto pay token when the receive token is stock', () => {
        store.set(fromAddressAtom, '0xcrypto-56');
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(toAddressAtom, stockToken.address);
        store.set(toChainIdAtom, stockToken.chainId);
        store.set(toStockTokenAtom, stockToken);
        store.set(toTokenKindAtom, 'stock');

        store.set(setFromTokenAtom, {
            address: '0xcrypto',
            chainId: 1,
            token: { address: '0xcrypto', symbol: 'ETH', name: 'Ether', decimals: 18, chainId: 1 },
        });

        expect(store.get(fromAddressAtom)).toBe('0xcrypto-56');
        expect(store.get(fromChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(toStockTokenAtom)).toEqual(stockToken);
        expect(store.get(toTokenKindAtom)).toBe('stock');
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('replaces the current stock receive token with crypto on another network', () => {
        const solanaStock = { ...stockToken, address: 'SoStock', chainId: 101 };
        store.set(fromAddressAtom, 'SoCrypto');
        store.set(fromChainIdAtom, 501);
        store.set(toAddressAtom, solanaStock.address);
        store.set(toChainIdAtom, solanaStock.chainId);
        store.set(toStockTokenAtom, solanaStock);
        store.set(toTokenKindAtom, 'stock');

        store.set(setToTokenAtom, {
            address: '0xcrypto',
            chainId: 1,
            token: { address: '0xcrypto', symbol: 'ETH', name: 'Ether', decimals: 18, chainId: 1 },
        });

        expect(store.get(fromAddressAtom)).toBe('SoCrypto');
        expect(store.get(fromChainIdAtom)).toBe(501);
        expect(store.get(toAddressAtom)).toBe('0xcrypto');
        expect(store.get(toChainIdAtom)).toBe(1);
        expect(store.get(toStockTokenAtom)).toBeNull();
        expect(store.get(toTokenKindAtom)).toBe('crypto');
        expect(store.get(fromAmountAtom)).toBe('1');
        expect(store.get(isCrossChainAtom)).toBe(true);
    });

    it('moves an existing crypto pay token to the network of a selected stock receive token', () => {
        store.set(setToTokenAtom, { address: stockToken.address, chainId: stockToken.chainId, token: stockToken });

        expect(store.get(toStockTokenAtom)).toEqual(stockToken);
        expect(store.get(toTokenKindAtom)).toBe('stock');
        expect(store.get(fromChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(fromTokenKindAtom)).toBe('crypto');
        expect(store.get(fromAmountAtom)).toBe('');
        expect(store.get(isCrossChainAtom)).toBe(false);
    });

    it('rejects an off-network stock token when the opposite side is already stock', () => {
        store.set(fromAddressAtom, stockToken.address);
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(fromStockTokenAtom, stockToken);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toAddressAtom, '0xcrypto-56');
        store.set(toChainIdAtom, stockToken.chainId);

        const ethereumStock = { ...stockToken, address: '0xeth-stock', chainId: 1 };
        store.set(setToTokenAtom, {
            address: ethereumStock.address,
            chainId: ethereumStock.chainId,
            token: ethereumStock,
        });

        expect(store.get(fromStockTokenAtom)).toEqual(stockToken);
        expect(store.get(toStockTokenAtom)).toBeNull();
        expect(store.get(toAddressAtom)).toBe('0xcrypto-56');
        expect(store.get(toChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('allows two different stock tokens on the same network', () => {
        store.set(fromAddressAtom, stockToken.address);
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(fromStockTokenAtom, stockToken);
        store.set(fromTokenKindAtom, 'stock');

        const secondStock = { ...stockToken, address: '0xstock-two', symbol: 'STOCK2' };
        store.set(setToTokenAtom, {
            address: secondStock.address,
            chainId: secondStock.chainId,
            token: secondStock,
        });

        expect(store.get(fromStockTokenAtom)).toEqual(stockToken);
        expect(store.get(toStockTokenAtom)).toEqual(secondStock);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('allows a crypto receive token on the wallet alias of a Solana stock pay network', () => {
        const solanaStock = { ...stockToken, address: 'SoStock', chainId: 101 };
        store.set(fromAddressAtom, solanaStock.address);
        store.set(fromChainIdAtom, solanaStock.chainId);
        store.set(fromStockTokenAtom, solanaStock);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toChainIdAtom, 501);

        store.set(setToTokenAtom, {
            address: 'SoCrypto',
            chainId: 501,
            token: { address: 'SoCrypto', symbol: 'SOL', name: 'Solana', decimals: 9, chainId: 501 },
        });

        expect(store.get(fromStockTokenAtom)).toEqual(solanaStock);
        expect(store.get(toAddressAtom)).toBe('SoCrypto');
        expect(store.get(toChainIdAtom)).toBe(501);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('allows a crypto pay token on the wallet alias of a Solana stock receive network', () => {
        const solanaStock = { ...stockToken, address: 'SoStock', chainId: 101 };
        store.set(fromChainIdAtom, 501);
        store.set(toAddressAtom, solanaStock.address);
        store.set(toChainIdAtom, solanaStock.chainId);
        store.set(toStockTokenAtom, solanaStock);
        store.set(toTokenKindAtom, 'stock');

        store.set(setFromTokenAtom, {
            address: 'SoCrypto',
            chainId: 501,
            token: { address: 'SoCrypto', symbol: 'SOL', name: 'Solana', decimals: 9, chainId: 501 },
        });

        expect(store.get(fromAddressAtom)).toBe('SoCrypto');
        expect(store.get(fromChainIdAtom)).toBe(501);
        expect(store.get(toStockTokenAtom)).toEqual(solanaStock);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('allows stock tokens across the two Solana chain aliases', () => {
        const apiStock = { ...stockToken, address: 'SoStockApi', chainId: 101 };
        const walletStock = { ...stockToken, address: 'SoStockWallet', chainId: 501 };
        store.set(fromAddressAtom, apiStock.address);
        store.set(fromChainIdAtom, apiStock.chainId);
        store.set(fromStockTokenAtom, apiStock);
        store.set(fromTokenKindAtom, 'stock');

        store.set(setToTokenAtom, {
            address: walletStock.address,
            chainId: walletStock.chainId,
            token: walletStock,
        });

        expect(store.get(fromStockTokenAtom)).toEqual(apiStock);
        expect(store.get(toStockTokenAtom)).toEqual(walletStock);
        expect(store.get(fromAmountAtom)).toBe('1');
        expect(store.get(isCrossChainAtom)).toBe(false);
    });

    it('does not treat case-distinct Solana addresses as the same token', () => {
        store.set(fromAddressAtom, 'SoAbC123');
        store.set(fromChainIdAtom, 101);
        store.set(toChainIdAtom, 501);

        store.set(setToTokenAtom, {
            address: 'SoaBc123',
            chainId: 501,
            token: { address: 'SoaBc123', symbol: 'SOLX', name: 'Solana token', decimals: 9, chainId: 501 },
        });

        expect(store.get(fromAddressAtom)).toBe('SoAbC123');
        expect(store.get(toAddressAtom)).toBe('SoaBc123');
    });

    it('preserves stock metadata when the pair is flipped', () => {
        store.set(fromAddressAtom, stockToken.address);
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(fromStockTokenAtom, stockToken);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toAddressAtom, '0xcrypto');
        store.set(toChainIdAtom, stockToken.chainId);

        store.set(swapTokensAtom);

        expect(store.get(toStockTokenAtom)).toEqual(stockToken);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(toTokenKindAtom)).toBe('stock');
        expect(store.get(toAddressAtom)).toBe(stockToken.address);
    });

    it('treats Solana aliases as the same network', () => {
        store.set(fromChainIdAtom, 101);
        store.set(toChainIdAtom, 501);

        expect(store.get(isCrossChainAtom)).toBe(false);
    });
});
