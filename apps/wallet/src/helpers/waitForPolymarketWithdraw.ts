import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';

import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/**
 * Polls the Polymarket withdraw status until it settles and returns the final status.
 * `pending`, `delayed` and unknown statuses keep polling (a delayed bridge still delivers); `fail` and `refund` throw.
 * Bridges to another chain can take minutes, so it polls for up to 5 minutes (150 × 2 s).
 */
export async function waitForPolymarketWithdraw(hash: string, isBridge: boolean, isDepositAddress: boolean) {
    return retry(
        async () => {
            const result = await getFireflyEndpoint().getPolymarketWithdrawStatus(hash, isBridge, isDepositAddress);
            switch (result.status) {
                case 'success':
                    return result;
                case 'fail':
                    throw new Error('Polymarket withdraw failed');
                case 'refund':
                    throw new Error('Polymarket withdraw was refunded');
                // pending, delayed, and any status this client does not know yet
                default:
                    throw new InvalidResultError();
            }
        },
        { times: 150, interval: 2000 },
    );
}
