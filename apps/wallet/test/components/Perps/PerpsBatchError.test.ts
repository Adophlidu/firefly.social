import { ApiRequestError } from '@nktkas/hyperliquid/api/exchange';
import { describe, expect, it } from 'vitest';

import { PerpsBatchError, toPerpsBatchError } from '#/components/Perps/PerpsBatchError.js';

describe('partial perpetual batch results', () => {
    it('keeps only successful cancellation IDs and counts failed requests', () => {
        const error = new ApiRequestError({
            response: { data: { statuses: ['success', { error: 'Already filled' }, 'success'] } },
        });
        expect(toPerpsBatchError(error, [11, 12, 13])).toMatchObject({
            orderNotifications: [
                { orderId: 11, status: 'canceled' },
                { orderId: 13, status: 'canceled' },
            ],
            failedCount: 1,
            message: error.message,
        });
    });

    it('keeps successful close orders when another close fails', () => {
        const error = new ApiRequestError({
            response: { data: { statuses: [{ filled: { oid: 11 } }, { error: 'Insufficient liquidity' }] } },
        });
        expect(toPerpsBatchError(error)).toBeInstanceOf(PerpsBatchError);
        expect(toPerpsBatchError(error)).toMatchObject({
            orderNotifications: [{ orderId: 11, status: 'filled' }],
            failedCount: 1,
        });
    });

    it.each([
        new Error('offline'),
        new ApiRequestError({ status: 'err', response: 'Rejected' }),
        new ApiRequestError({ response: { data: { statuses: [{ error: 'Rejected' }] } } }),
    ])('preserves failures without confirmed successful orders', (error) => {
        expect(toPerpsBatchError(error)).toBe(error);
    });
});
