import { describe, expect, it } from 'vitest';

import { resolveTransferQuickTokenAmount, resolveTransferQuickUsdAmount } from '#/helpers/transfer/quickAmount.js';

describe('resolveTransferQuickUsdAmount', () => {
    it('Max deducts a resolved fee and never goes below zero', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 10.5, feeUsd: 0.42 })).toBe('10.08');
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 1, feeUsd: 3 })).toBe('0');
    });

    it('Max keeps the full balance while the fee is unresolved or free', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 10.555, feeUsd: null })).toBe('10.55');
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 10.555, feeUsd: 0 })).toBe('10.55');
    });

    it('partial rates take a truncated share, without fee deduction', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 0.25, availableUsd: 10, feeUsd: 0.5 })).toBe('2.5');
        expect(resolveTransferQuickUsdAmount({ rate: 0.5, availableUsd: 9.999, feeUsd: null })).toBe('4.99');
    });

    it('returns an empty amount when the balance is missing or zero', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: null, feeUsd: 1 })).toBe('');
        expect(resolveTransferQuickUsdAmount({ rate: 0.25, availableUsd: 0, feeUsd: null })).toBe('');
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: Number.NaN, feeUsd: null })).toBe('');
    });
});

describe('resolveTransferQuickTokenAmount', () => {
    it('partial rates take a share of the token balance', () => {
        expect(resolveTransferQuickTokenAmount({ rate: 0.5, balance: 2, price: 1500, decimals: 4, feeUsd: null })).toBe(
            '1',
        );
        expect(
            resolveTransferQuickTokenAmount({ rate: 0.25, balance: '9.999', price: 3, decimals: 2, feeUsd: 0 }),
        ).toBe('2.49');
    });

    it('Max deducts the fee in USD before converting back to token units', () => {
        // 2 tokens × $1500 − $500 fee = $2500 spendable → 1.6666 → floor(4) → 1.6666
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 2, price: 1500, decimals: 4, feeUsd: 500 })).toBe(
            '1.6666',
        );
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 2, price: 1500, decimals: 4, feeUsd: null })).toBe(
            '2',
        );
        // A fee larger than the balance clamps to zero, never negative.
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 1, price: 1, decimals: 2, feeUsd: 5 })).toBe('0');
    });

    it('yields no amount without a usable balance or price', () => {
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: null, price: 10, decimals: 4, feeUsd: null })).toBe(
            '',
        );
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 2, price: 0, decimals: 4, feeUsd: null })).toBe('');
        expect(
            resolveTransferQuickTokenAmount({ rate: 0.5, balance: 2, price: undefined, decimals: 4, feeUsd: 1 }),
        ).toBe('');
    });
});
