import { isRenaissTransferSettled } from '@dimensiondev/renaiss/isRenaissTransferSettled';
import { RenaissTransferStatus, type RenaissTransferStatusResponse } from '@dimensiondev/renaiss/types';
import { delay } from '@dimensiondev/utils/delay';

import { RENAISS_TRANSFER_POLL_INTERVAL, RENAISS_TRANSFER_POLL_TIMEOUT } from '#/constants/cards.js';
import { logger } from '#/lib/Logger.js';
import { getRenaissDepositStatus, getRenaissWithdrawStatus } from '#/providers/renaiss/renaissApi.js';

interface WaitForRenaissTransferStatusOptions {
    chainId?: number;
    interval?: number;
    timeout?: number;
    /**
     * A cross-chain withdraw: `success` counts only with `method: 'relay'`. Before Relay has a record
     * the backend reads the BSC receipt and answers `success` with `method: 'onchain'` while the bridge
     * has not filled yet, so that answer keeps the poll going.
     */
    requireRelayDelivery?: boolean;
}

/**
 * Polls `wallet/<kind>/status` every 3 s until the transfer settles (`success` or `fail`) and
 * resolves that status. The route answers `pending` forever for a hash it never sees, so after
 * 5 minutes this resolves `{ status: 'pending' }` instead, and callers show "still processing"
 * rather than an error. A failed poll request is retried until the deadline. With
 * `requireRelayDelivery`, an `onchain` success is not settled yet (see the option).
 */
export async function waitForRenaissTransferStatus(
    kind: 'deposit' | 'withdraw',
    hash: string,
    {
        chainId,
        interval = RENAISS_TRANSFER_POLL_INTERVAL,
        timeout = RENAISS_TRANSFER_POLL_TIMEOUT,
        requireRelayDelivery = false,
    }: WaitForRenaissTransferStatusOptions = {},
): Promise<RenaissTransferStatusResponse> {
    const getStatus = kind === 'deposit' ? getRenaissDepositStatus : getRenaissWithdrawStatus;
    const deadline = Date.now() + timeout;
    let last: RenaissTransferStatusResponse | null = null;

    while (true) {
        try {
            last = await getStatus(hash, chainId);
            const isUndelivered =
                requireRelayDelivery && last.status === RenaissTransferStatus.Success && last.method !== 'relay';
            if (isRenaissTransferSettled(last.status) && !isUndelivered) return last;
        } catch (error) {
            logger.warn('[cards] transfer status poll failed', { kind, hash, error });
        }

        if (Date.now() + interval > deadline) break;
        await delay(interval);
    }

    return {
        hash,
        method: last?.method ?? 'onchain',
        chainId: last?.chainId ?? chainId ?? 0,
        destinationChainId: last?.destinationChainId ?? chainId ?? 0,
        destinationHash: last?.destinationHash ?? null,
        error: null,
        status: RenaissTransferStatus.Pending,
    };
}

/** A deposit or withdraw the backend reported as `fail`; the message is its `error`. */
export class RenaissTransferFailedError extends Error {
    override name = 'RenaissTransferFailedError';

    constructor(public readonly response: RenaissTransferStatusResponse) {
        super(response.error || 'Transfer failed');
    }
}
