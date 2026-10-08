import { describe, expect, it } from 'vitest';

import { resolveSendQuickAmount } from '#/helpers/send/sendQuickAmount.js';

describe('resolveSendQuickAmount', () => {
    it('partial rates take a floored share of the balance', () => {
        expect(resolveSendQuickAmount({ rate: 0.25, availableBalance: '2', decimals: 4, gasAmount: null })).toBe('0.5');
        expect(resolveSendQuickAmount({ rate: 0.5, availableBalance: '9.999', decimals: 2, gasAmount: null })).toBe(
            '4.99',
        );
    });

    it('Max deducts the gas estimate when provided, never below zero', () => {
        expect(resolveSendQuickAmount({ rate: 1, availableBalance: '1.5', decimals: 4, gasAmount: '0.02' })).toBe(
            '1.48',
        );
        expect(resolveSendQuickAmount({ rate: 1, availableBalance: '1', decimals: 4, gasAmount: '2' })).toBe('0');
    });

    it('Max keeps the full balance while gas is unresolved or not deducted (ERC-20 sends)', () => {
        expect(resolveSendQuickAmount({ rate: 1, availableBalance: '1.5', decimals: 4, gasAmount: null })).toBe('1.5');
        expect(
            resolveSendQuickAmount({ rate: 1, availableBalance: '1.5', decimals: 4, gasAmount: 'not-a-number' }),
        ).toBe('1.5');
    });

    it('floors to the token decimals and strips trailing zeros', () => {
        expect(resolveSendQuickAmount({ rate: 0.25, availableBalance: '1', decimals: 6, gasAmount: null })).toBe(
            '0.25',
        );
        expect(
            resolveSendQuickAmount({ rate: 1, availableBalance: '0.30000000004', decimals: 6, gasAmount: null }),
        ).toBe('0.3');
    });

    it('returns an empty amount without a usable balance', () => {
        expect(resolveSendQuickAmount({ rate: 1, availableBalance: null, decimals: 4, gasAmount: null })).toBe('');
        expect(resolveSendQuickAmount({ rate: 0.5, availableBalance: '0', decimals: 4, gasAmount: null })).toBe('');
    });
});
