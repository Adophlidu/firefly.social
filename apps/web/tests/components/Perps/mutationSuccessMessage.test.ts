import type { PerpsMutationOperation, PerpsMutationStatus } from '@dimensiondev/iframe-bridge';
import { describe, expect, it } from 'vitest';

import { getPerpsMutationSuccessMessage } from '#/components/Perps/getPerpsMutationSuccessMessage.js';

describe('Perpetuals mutation success messages', () => {
    it('does not report positions as closed based on order acknowledgements', () => {
        expect(
            getPerpsMutationSuccessMessage({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'close-all',
                status: 'success',
                orderNotifications: [
                    { orderId: 1, status: 'filled' },
                    { orderId: 2, status: 'open' },
                ],
            }),
        ).toBe('Close orders submitted.');
    });

    it.each<[PerpsMutationOperation, string]>([
        ['place-order', 'Order submitted.'],
        ['add-margin', 'Margin added.'],
        ['edit-tpsl', 'TP/SL update submitted.'],
        ['market-close', 'Close order submitted.'],
        ['limit-close', 'Order submitted.'],
        ['cancel-order', 'Order canceled'],
        ['modify-order', 'Order update submitted.'],
        ['cancel-all', 'Orders canceled.'],
        ['close-all', 'Close orders submitted.'],
        ['deposit', 'Deposit submitted.'],
        ['withdraw', 'Withdrawal submitted.'],
    ])('returns operation-specific feedback for %s', (operation, message) => {
        expect(
            getPerpsMutationSuccessMessage({
                type: 'PERPS_MUTATION_SETTLED',
                operation,
                status: 'success',
            }),
        ).toBe(message);
    });

    it.each<PerpsMutationStatus>(['failed', 'cancelled'])('does not return host feedback for %s results', (status) => {
        expect(
            getPerpsMutationSuccessMessage({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'place-order',
                status,
            }),
        ).toBeUndefined();
    });

    it('keeps partial failures in the wallet', () => {
        expect(
            getPerpsMutationSuccessMessage({
                type: 'PERPS_MUTATION_SETTLED',
                operation: 'close-all',
                status: 'failed',
                partial: true,
            }),
        ).toBeUndefined();
    });
});
