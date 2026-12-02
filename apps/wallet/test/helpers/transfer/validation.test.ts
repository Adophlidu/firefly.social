import { describe, expect, it } from 'vitest';

import { resolveTransferQuickTokenAmount } from '#/helpers/transfer/quickAmount.js';
import { resolveTransferValidation } from '#/helpers/transfer/validation.js';

describe('resolveTransferValidation', () => {
    it('requires a destination before anything else', () => {
        expect(resolveTransferValidation({ hasDestination: false, amount: '5', minUsd: 3, availableUsd: 10 })).toBe(
            'destination-required',
        );
    });

    it('requires a positive amount', () => {
        expect(resolveTransferValidation({ hasDestination: true, amount: '', minUsd: 3, availableUsd: 10 })).toBe(
            'amount-required',
        );
        expect(resolveTransferValidation({ hasDestination: true, amount: '0', minUsd: 3, availableUsd: 10 })).toBe(
            'amount-required',
        );
    });

    it('rejects unavailable routes before amount rules', () => {
        expect(
            resolveTransferValidation({
                hasDestination: true,
                amount: '5',
                minUsd: 3,
                availableUsd: 10,
                routeUnavailable: true,
            }),
        ).toBe('route-unavailable');
    });

    it('enforces the pair minimum', () => {
        expect(resolveTransferValidation({ hasDestination: true, amount: '2.99', minUsd: 3, availableUsd: 10 })).toBe(
            'below-minimum',
        );
        expect(
            resolveTransferValidation({ hasDestination: true, amount: '3', minUsd: 3, availableUsd: 10 }),
        ).toBeNull();
    });

    it('holds the minimum against what the destination receives when that is known', () => {
        // 5 USDC at $0.9996: under the floor by USD value, exactly on it by what arrives.
        expect(
            resolveTransferValidation({
                hasDestination: true,
                amount: '4.998',
                receivedAmount: '5',
                minUsd: 5,
                availableUsd: 7,
            }),
        ).toBeNull();
        // 4.998 USDC at $1.002: over the floor by USD value, short of it by what arrives.
        expect(
            resolveTransferValidation({
                hasDestination: true,
                amount: '5.008',
                receivedAmount: '4.998',
                minUsd: 5,
                availableUsd: 7,
            }),
        ).toBe('below-minimum');
    });

    it('still reads the balance in USD when the minimum uses the received amount', () => {
        expect(
            resolveTransferValidation({
                hasDestination: true,
                amount: '8',
                receivedAmount: '8',
                minUsd: 5,
                availableUsd: 7,
            }),
        ).toBe('insufficient-balance');
    });

    it('flags insufficient balance, treating unreadable availability as zero', () => {
        expect(resolveTransferValidation({ hasDestination: true, amount: '5', minUsd: 3, availableUsd: 4.99 })).toBe(
            'insufficient-balance',
        );
        expect(resolveTransferValidation({ hasDestination: true, amount: '5', minUsd: 3, availableUsd: null })).toBe(
            'insufficient-balance',
        );
        expect(
            resolveTransferValidation({ hasDestination: true, amount: '5', minUsd: 3, availableUsd: '6' }),
        ).toBeNull();
    });

    it('holds the amount plus the reserve against the balance', () => {
        // 7.95 of 7.95582 leaves nothing for 1 USD paid on top of the amount.
        expect(
            resolveTransferValidation({
                hasDestination: true,
                amount: '7.95',
                minUsd: 1,
                availableUsd: 7.95582,
                reserveUsd: 1,
            }),
        ).toBe('insufficient-balance');
        // Exactly the balance once the reserve is added, without float error.
        expect(
            resolveTransferValidation({
                hasDestination: true,
                amount: '6.95',
                minUsd: 1,
                availableUsd: 7.95,
                reserveUsd: 1,
            }),
        ).toBeNull();
    });

    it('checks a token-unit amount against the token balance, not its USD conversion', () => {
        // A native-token Max: balance − gas reserve. In USD the three float products below add up
        // to a hair above the balance (4283.4124875150355 + 1.0690007503709211 > 4284.481488265406).
        const balance = '1.382492171361171529';
        const reserve = '0.000344939095340880';
        const price = 3099.1;
        const amount = resolveTransferQuickTokenAmount({ rate: 1, balance, price, decimals: 18, reserve });
        const usd = {
            hasDestination: true,
            amount: String(Number(amount) * price),
            minUsd: 1,
            availableUsd: Number(balance) * price,
            reserveUsd: Number(reserve) * price,
        };
        expect(resolveTransferValidation(usd)).toBe('insufficient-balance');
        expect(resolveTransferValidation({ ...usd, spend: { amount, available: balance, reserve } })).toBeNull();
        // One unit past Max no longer leaves the reserve.
        expect(
            resolveTransferValidation({
                ...usd,
                spend: { amount: '1.38214723226583065', available: balance, reserve },
            }),
        ).toBe('insufficient-balance');
    });
});
