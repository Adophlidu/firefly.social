import type { PerpsMutationSettled } from '@dimensiondev/iframe-bridge';
import { describe, expect, it } from 'vitest';

import { resolvePerpsOrderShare } from '#/components/Perps/perpsOrderShare.js';

const filled: PerpsMutationSettled = {
    type: 'PERPS_MUTATION_SETTLED',
    operation: 'place-order',
    status: 'success',
    coin: 'BTC',
    orderOutcome: 'filled',
    opensPosition: true,
    orderNotifications: [{ orderId: 1, status: 'filled', coin: 'BTC', side: 'B' }],
};

describe('resolvePerpsOrderShare', () => {
    it('offers a filled order that opened a position, on the side it took', () => {
        expect(resolvePerpsOrderShare(filled)).toEqual({ coin: 'BTC', side: 'long' });
        expect(
            resolvePerpsOrderShare({
                ...filled,
                coin: 'xyz:TSLA-USDC',
                orderNotifications: [{ orderId: 2, status: 'filled', side: 'A' }],
            }),
        ).toEqual({ coin: 'xyz:TSLA', side: 'short' });
    });

    it('skips an order that reduced a position or does not say', () => {
        expect(resolvePerpsOrderShare({ ...filled, opensPosition: false })).toBeNull();
        expect(resolvePerpsOrderShare({ ...filled, opensPosition: undefined })).toBeNull();
    });

    it('skips a resting order, a failure and other operations', () => {
        expect(resolvePerpsOrderShare({ ...filled, orderOutcome: 'resting' })).toBeNull();
        expect(resolvePerpsOrderShare({ ...filled, status: 'failed', orderOutcome: undefined })).toBeNull();
        expect(resolvePerpsOrderShare({ ...filled, operation: 'market-close', orderOutcome: undefined })).toBeNull();
    });

    it('skips when the side is unknown', () => {
        expect(resolvePerpsOrderShare({ ...filled, orderNotifications: undefined })).toBeNull();
    });
});
