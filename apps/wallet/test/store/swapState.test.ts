import { createStore } from 'jotai';
import { beforeEach, describe, expect, it } from 'vitest';

import { getDefaultSwapToken } from '../../src/providers/swap/defaultTokens.js';
import {
    fromAddressAtom,
    fromAmountAtom,
    fromChainIdAtom,
    fromStockTokenAtom,
    fromTokenKindAtom,
    isCrossChainAtom,
    selectedPayWalletAtom,
    selectedReceiveWalletAtom,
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

const ethereumDefaults = getDefaultSwapToken(1)!;
const bnbDefaults = getDefaultSwapToken(56)!;
const ethereumNativeToken = {
    address: ethereumDefaults.first.contractAddress,
    symbol: ethereumDefaults.first.symbol,
    name: 'Ether',
    decimals: ethereumDefaults.first.decimals,
    chainId: 1,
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
        store.set(selectedPayWalletAtom, null);
        store.set(selectedReceiveWalletAtom, null);
    });

    it('moves the opposite side to the selected stock network', () => {
        store.set(setFromTokenAtom, { address: stockToken.address, chainId: stockToken.chainId, token: stockToken });

        expect(store.get(fromStockTokenAtom)).toEqual(stockToken);
        expect(store.get(fromTokenKindAtom)).toBe('stock');
        expect(store.get(toAddressAtom)).toBe(bnbDefaults.first.contractAddress);
        expect(store.get(toChainIdAtom)).toBe(56);
        expect(store.get(toStockTokenAtom)).toBeNull();
        expect(store.get(toTokenKindAtom)).toBe('crypto');
        expect(store.get(isCrossChainAtom)).toBe(false);
    });

    it('keeps a newly selected crypto receive token and resets an off-network stock pay token', () => {
        store.set(fromAddressAtom, stockToken.address);
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(fromStockTokenAtom, stockToken);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toAddressAtom, '0xcrypto-56');
        store.set(toChainIdAtom, stockToken.chainId);

        store.set(setToTokenAtom, {
            address: ethereumNativeToken.address,
            chainId: ethereumNativeToken.chainId,
            token: ethereumNativeToken,
        });

        expect(store.get(fromAddressAtom)).toBe(ethereumDefaults.second.contractAddress);
        expect(store.get(fromChainIdAtom)).toBe(1);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(fromTokenKindAtom)).toBe('crypto');
        expect(store.get(toAddressAtom)).toBe(ethereumNativeToken.address);
        expect(store.get(toChainIdAtom)).toBe(1);
        expect(store.get(toStockTokenAtom)).toBeNull();
        expect(store.get(toTokenKindAtom)).toBe('crypto');
        expect(store.get(fromAmountAtom)).toBe('');
        expect(store.get(isCrossChainAtom)).toBe(false);
    });

    it('keeps a newly selected crypto pay token and resets an off-network stock receive token', () => {
        store.set(fromAddressAtom, '0xcrypto-56');
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(toAddressAtom, stockToken.address);
        store.set(toChainIdAtom, stockToken.chainId);
        store.set(toStockTokenAtom, stockToken);
        store.set(toTokenKindAtom, 'stock');

        store.set(setFromTokenAtom, {
            address: ethereumNativeToken.address,
            chainId: ethereumNativeToken.chainId,
            token: ethereumNativeToken,
        });

        expect(store.get(fromAddressAtom)).toBe(ethereumNativeToken.address);
        expect(store.get(fromChainIdAtom)).toBe(1);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(fromTokenKindAtom)).toBe('crypto');
        expect(store.get(toAddressAtom)).toBe(ethereumDefaults.second.contractAddress);
        expect(store.get(toChainIdAtom)).toBe(1);
        expect(store.get(toStockTokenAtom)).toBeNull();
        expect(store.get(toTokenKindAtom)).toBe('crypto');
        expect(store.get(fromAmountAtom)).toBe('1');
        expect(store.get(isCrossChainAtom)).toBe(false);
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

    it('replaces the current stock pay token with crypto on another network', () => {
        const solanaStock = { ...stockToken, address: 'SoStock', chainId: 101 };
        store.set(fromAddressAtom, solanaStock.address);
        store.set(fromChainIdAtom, solanaStock.chainId);
        store.set(fromStockTokenAtom, solanaStock);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toAddressAtom, 'SoCrypto');
        store.set(toChainIdAtom, 501);

        store.set(setFromTokenAtom, {
            address: ethereumNativeToken.address,
            chainId: ethereumNativeToken.chainId,
            token: ethereumNativeToken,
        });

        expect(store.get(fromAddressAtom)).toBe(ethereumNativeToken.address);
        expect(store.get(fromChainIdAtom)).toBe(1);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(fromTokenKindAtom)).toBe('crypto');
        expect(store.get(toAddressAtom)).toBe('SoCrypto');
        expect(store.get(toChainIdAtom)).toBe(501);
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

    it('keeps a newly selected stock token and resets an off-network stock token on the opposite side', () => {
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

        expect(store.get(fromAddressAtom)).toBe(ethereumDefaults.first.contractAddress);
        expect(store.get(fromChainIdAtom)).toBe(1);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(fromTokenKindAtom)).toBe('crypto');
        expect(store.get(toAddressAtom)).toBe(ethereumStock.address);
        expect(store.get(toChainIdAtom)).toBe(1);
        expect(store.get(toStockTokenAtom)).toEqual(ethereumStock);
        expect(store.get(toTokenKindAtom)).toBe('stock');
        expect(store.get(fromAmountAtom)).toBe('');
        expect(store.get(isCrossChainAtom)).toBe(false);
    });

    it('keeps the existing pair when a stock-involved network has no default counterpart', () => {
        store.set(fromAddressAtom, stockToken.address);
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(fromStockTokenAtom, stockToken);
        store.set(fromTokenKindAtom, 'stock');
        store.set(toAddressAtom, '0xcrypto-56');
        store.set(toChainIdAtom, stockToken.chainId);

        const unsupportedToken = {
            address: '0xunsupported',
            symbol: 'UNSUPPORTED',
            name: 'Unsupported',
            decimals: 18,
            chainId: 999_999,
        };
        const selectionAccepted = store.set(setToTokenAtom, {
            address: unsupportedToken.address,
            chainId: unsupportedToken.chainId,
            token: unsupportedToken,
        });

        expect(selectionAccepted).toBe(false);
        expect(store.get(fromAddressAtom)).toBe(stockToken.address);
        expect(store.get(fromChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromStockTokenAtom)).toEqual(stockToken);
        expect(store.get(fromTokenKindAtom)).toBe('stock');
        expect(store.get(toAddressAtom)).toBe('0xcrypto-56');
        expect(store.get(toChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('rejects an unsupported stock-involved pay selection without partially updating the pair', () => {
        store.set(fromAddressAtom, '0xcrypto-56');
        store.set(fromChainIdAtom, stockToken.chainId);
        store.set(toAddressAtom, stockToken.address);
        store.set(toChainIdAtom, stockToken.chainId);
        store.set(toStockTokenAtom, stockToken);
        store.set(toTokenKindAtom, 'stock');

        const unsupportedStock = { ...stockToken, address: '0xunsupported-stock', chainId: 999_999 };
        const selectionAccepted = store.set(setFromTokenAtom, {
            address: unsupportedStock.address,
            chainId: unsupportedStock.chainId,
            token: unsupportedStock,
        });

        expect(selectionAccepted).toBe(false);
        expect(store.get(fromAddressAtom)).toBe('0xcrypto-56');
        expect(store.get(fromChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(fromStockTokenAtom)).toBeNull();
        expect(store.get(toAddressAtom)).toBe(stockToken.address);
        expect(store.get(toChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(toStockTokenAtom)).toEqual(stockToken);
        expect(store.get(fromAmountAtom)).toBe('1');
    });

    it('clears the receive wallet override when stock reconciliation moves it across wallet types', () => {
        const solanaStock = { ...stockToken, address: 'SoStock', chainId: 101 };
        store.set(selectedReceiveWalletAtom, '0xevm-receive');

        store.set(setFromTokenAtom, {
            address: solanaStock.address,
            chainId: solanaStock.chainId,
            token: solanaStock,
        });

        expect(store.get(toChainIdAtom)).toBe(101);
        expect(store.get(selectedReceiveWalletAtom)).toBeNull();
    });

    it('clears the pay wallet override when stock reconciliation moves it across wallet types', () => {
        const solanaStock = { ...stockToken, address: 'SoStock', chainId: 101 };
        store.set(selectedPayWalletAtom, '0xevm-pay');

        store.set(setToTokenAtom, {
            address: solanaStock.address,
            chainId: solanaStock.chainId,
            token: solanaStock,
        });

        expect(store.get(fromChainIdAtom)).toBe(101);
        expect(store.get(selectedPayWalletAtom)).toBeNull();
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
        expect(store.get(fromChainIdAtom)).toBe(stockToken.chainId);
        expect(store.get(toChainIdAtom)).toBe(secondStock.chainId);
        expect(store.get(fromAmountAtom)).toBe('1');
        expect(store.get(isCrossChainAtom)).toBe(false);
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
