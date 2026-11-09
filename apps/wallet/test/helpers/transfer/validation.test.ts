import { describe, expect, it } from 'vitest';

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
});
