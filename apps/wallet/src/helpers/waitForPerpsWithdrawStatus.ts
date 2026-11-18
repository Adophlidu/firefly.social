import { InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';

import { resolvePerpsWithdrawFailReason, resolvePerpsWithdrawOutcome } from '#/helpers/perpsWithdrawStatus.js';
import type { PerpsWithdrawStatus } from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/** Terminal withdraw failure (`fail`/`failure`/`refund`), carrying the backend's reason. */
export class PerpsWithdrawFailedError extends Error {
    constructor(public readonly status: PerpsWithdrawStatus) {
        super(resolvePerpsWithdrawFailReason(status));
        this.name = 'PerpsWithdrawFailedError';
    }
}

/**
 * Polls `GET /v1/perps/withdraw/status` until the withdraw settles.
 * `success` and `delayed` resolve (`delayed` = funds arriving later, not lost);
 * `fail`/`failure`/`refund` throw `PerpsWithdrawFailedError` immediately. Relay bridges
 * can take minutes, so this polls slower than the Polymarket helper: 100 × 3 s.
 */
export async function waitForPerpsWithdrawStatus(requestId: string): Promise<PerpsWithdrawStatus> {
    return retry(
        async () => {
            const status = await getFireflyEndpoint().getPerpsWithdrawStatus(requestId);
            const outcome = resolvePerpsWithdrawOutcome(status);
            if (outcome === 'pending') throw new InvalidResultError();
            if (outcome === 'failed') throw new PerpsWithdrawFailedError(status);
            return status;
        },
        { times: 100, interval: 3000 },
    );
}
