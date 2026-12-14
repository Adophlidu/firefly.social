import type { RenaissUserAccount } from '@dimensiondev/renaiss/types';
import { FireflyApiError } from '@dimensiondev/utils/error';

import { RENAISS_NETWORK } from '#/constants/cards.js';
import { logger } from '#/libs/Logger.js';
import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Firefly's generic "Unknown exception". */
const UNKNOWN_EXCEPTION_CODE = 1000;

let hasLoggedUnknownException = false;

/**
 * Resolves any address (Privy, custodial owner or hosted EOA) to its Renaiss account. `null` when the
 * backend has no account for it; `depositAddress` is `null` when the account was never opened.
 */
export async function getRenaissUser(address: string) {
    try {
        return await renaissGet<RenaissUserAccount>('users/:address', { address });
    } catch (error) {
        // TODO(FW-8221): mainnet answers every `users/*` route with `{ code: 1000, error: ['Unknown
        // exception'] }` (known backend bug). Read it as "no account" there only, so a real outage
        // on testnet still surfaces; drop this once the backend returns a proper not-found.
        if (
            RENAISS_NETWORK === 'mainnet' &&
            error instanceof FireflyApiError &&
            error.code === UNKNOWN_EXCEPTION_CODE
        ) {
            if (!hasLoggedUnknownException) {
                hasLoggedUnknownException = true;
                logger.warn('[cards] Renaiss users/:address returned code 1000 on mainnet; treated as no account.');
            }
            return null;
        }
        throw error;
    }
}
