import { describe, expect, it } from 'vitest';

import { resolveTransferQuickTokenAmount, resolveTransferQuickUsdAmount } from '#/helpers/transfer/quickAmount.js';

describe('resolveTransferQuickUsdAmount', () => {
    it('Max keeps the reserve back and never goes below zero', () => {
        // 7.95582 USD with 1 USD paid on top of the amount.
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 7.95582, reserveUsd: 1 })).toBe('6.95');
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 0.5, reserveUsd: 1 })).toBe('0');
    });

    it('Max spends the whole balance without a reserve', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: 10.555, reserveUsd: 0 })).toBe('10.55');
    });

    it('partial rates take a truncated share, capped at Max', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 0.25, availableUsd: 10, reserveUsd: 1 })).toBe('2.5');
        expect(resolveTransferQuickUsdAmount({ rate: 0.5, availableUsd: 9.999, reserveUsd: 0 })).toBe('4.99');
        // 75% of 2 would leave 0.5 for a 1 reserve: capped at 2 - 1.
        expect(resolveTransferQuickUsdAmount({ rate: 0.75, availableUsd: 2, reserveUsd: 1 })).toBe('1');
    });

    it('returns an empty amount when the balance is missing or zero', () => {
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: null, reserveUsd: 1 })).toBe('');
        expect(resolveTransferQuickUsdAmount({ rate: 0.25, availableUsd: 0, reserveUsd: 0 })).toBe('');
        expect(resolveTransferQuickUsdAmount({ rate: 1, availableUsd: Number.NaN, reserveUsd: 0 })).toBe('');
    });
});

describe('resolveTransferQuickTokenAmount', () => {
    it('partial rates take a share of the token balance', () => {
        expect(resolveTransferQuickTokenAmount({ rate: 0.5, balance: 2, price: 1500, decimals: 4, reserve: 0 })).toBe(
            '1',
        );
        expect(
            resolveTransferQuickTokenAmount({ rate: 0.25, balance: '9.999', price: 3, decimals: 2, reserve: 0 }),
        ).toBe('2.49');
    });

    it('Max keeps the token-unit reserve back', () => {
        // 2 tokens − a 0.002 gas reserve = 1.998 tokens.
        expect(
            resolveTransferQuickTokenAmount({ rate: 1, balance: 2, price: 1500, decimals: 4, reserve: '0.002' }),
        ).toBe('1.998');
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 2, price: 1500, decimals: 4, reserve: 0 })).toBe(
            '2',
        );
        // A reserve larger than the balance clamps to zero, never negative.
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 1, price: 1, decimals: 2, reserve: 5 })).toBe('0');
    });

    it('yields no amount without a usable balance or price', () => {
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: null, price: 10, decimals: 4, reserve: 0 })).toBe(
            '',
        );
        expect(resolveTransferQuickTokenAmount({ rate: 1, balance: 2, price: 0, decimals: 4, reserve: 0 })).toBe('');
        expect(
            resolveTransferQuickTokenAmount({ rate: 0.5, balance: 2, price: undefined, decimals: 4, reserve: 1 }),
        ).toBe('');
    });
});
