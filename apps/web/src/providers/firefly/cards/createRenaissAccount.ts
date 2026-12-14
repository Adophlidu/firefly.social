import type { RenaissAccount } from '@dimensiondev/renaiss/types';

import { renaissPost } from '#/providers/firefly/cards/renaissRequest.js';

/**
 * Creates (or completes) the hosted Renaiss account: answers at once with `status: 'pending'` while
 * the backend signs in the hosted EOA and approves the contracts, `ready` once done; idempotent
 * (a call resumes an unfinished setup). Needs the payment PIN hash when the account has a PIN.
 */
export function createRenaissAccount(privyCodeHash?: string) {
    return renaissPost<RenaissAccount>('createAccount', privyCodeHash ? { privy_code_hash: privyCodeHash } : undefined);
}
