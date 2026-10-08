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
