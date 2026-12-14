import type { RenaissAccount } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** The signed-in account's Renaiss account. Only `ready === true` is usable. */
export function getRenaissAccount(signal?: AbortSignal) {
    return renaissGet<RenaissAccount>('account', undefined, { withSession: true, signal });
}
