import { describe, expect, it } from 'vitest';

import {
    MIN_FIREFLY_WALLET_BALANCE_USD,
    resolveTransferDepositRoute,
    shouldRouteToCryptoDeposit,
    TRANSFER_DEPOSIT_THRESHOLD_USD,
} from '#/hooks/bet/useOpenBetDeposit.js';

describe('shouldRouteToCryptoDeposit', () => {
    it('routes to crypto deposit when the balance is below the threshold', () => {
        expect(shouldRouteToCryptoDeposit('0.05')).toBe(true);
        expect(shouldRouteToCryptoDeposit('0')).toBe(true);
    });

    it('routes to crypto deposit when the balance is not yet loaded', () => {
        expect(shouldRouteToCryptoDeposit(undefined)).toBe(true);
    });

    it('does not route to crypto deposit at or above the threshold', () => {
        expect(shouldRouteToCryptoDeposit('0.1')).toBe(false);
        expect(shouldRouteToCryptoDeposit('100')).toBe(false);
    });

    it('treats the threshold as the exclusive lower bound', () => {
        expect(MIN_FIREFLY_WALLET_BALANCE_USD).toBe(0.1);
        // exactly at the threshold is NOT less-than, so it stays on the swap flow
        expect(shouldRouteToCryptoDeposit(String(MIN_FIREFLY_WALLET_BALANCE_USD))).toBe(false);
    });
});

describe('resolveTransferDepositRoute', () => {
    it('routes to Transfer with the richest non-target account as from when others total ≥ $10', () => {
        expect(TRANSFER_DEPOSIT_THRESHOLD_USD).toBe(10);
        expect(resolveTransferDepositRoute({ tokens: '6', predictions: '4', perps: '0' }, 'perps')).toEqual({
            from: 'tokens',
            to: 'perps',
        });
        expect(resolveTransferDepositRoute({ tokens: '3', predictions: '0', perps: '7' }, 'predictions')).toEqual({
            from: 'perps',
            to: 'predictions',
        });
    });

    it('picks a non-target source even when the deposit target itself is the largest account', () => {
        expect(resolveTransferDepositRoute({ tokens: '15', predictions: '0', perps: '500' }, 'perps')).toEqual({
            from: 'tokens',
            to: 'perps',
        });
        expect(resolveTransferDepositRoute({ tokens: '5', predictions: '200', perps: '12' }, 'predictions')).toEqual({
            from: 'perps',
            to: 'predictions',
        });
    });

    it('returns null when the non-target accounts total below $10', () => {
        expect(resolveTransferDepositRoute({ tokens: '5', predictions: '4.99', perps: '500' }, 'perps')).toBeNull();
        expect(resolveTransferDepositRoute({ tokens: '0', predictions: '0', perps: '0' }, 'predictions')).toBeNull();
    });
});
