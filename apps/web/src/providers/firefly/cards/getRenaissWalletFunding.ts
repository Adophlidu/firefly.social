import type { RenaissWalletFunding } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** Public; `balances.safeUsdt` is the Cards cash balance in 18-decimal USDT base units. */
export function getRenaissWalletFunding(safe: string) {
    return renaissGet<RenaissWalletFunding>('wallet/funding', { walletAddress: safe });
}
