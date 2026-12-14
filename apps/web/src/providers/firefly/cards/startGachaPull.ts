import type { GachaPullPrepareResponse, GachaPullSession } from '@dimensiondev/renaiss/types';

import { renaissPost, withPrivyCodeHash } from '#/providers/firefly/cards/renaissRequest.js';

/**
 * Submits a prepared pull; answers at once with the session to poll (`getGachaPullSession`). Never
 * call it twice with the same payload (2701); recover from `getUserPullHistory` instead. Sent once,
 * without the session's 401 refresh-and-retry (see `renaissPost`). A user with a payment PIN must
 * send its hash (`withWalletPinCode`), or the backend answers 2653.
 */
export function startGachaPull(
    {
        permit2TypedData,
        unsignedPullPayload,
    }: Pick<GachaPullPrepareResponse, 'permit2TypedData' | 'unsignedPullPayload'>,
    privyCodeHash?: string,
) {
    return renaissPost<Pick<GachaPullSession, 'sessionId' | 'status'>>(
        'gacha/pull/stream',
        { permit2TypedData, unsignedPullPayload, ...withPrivyCodeHash(privyCodeHash) },
        { singleShot: true },
    );
}
