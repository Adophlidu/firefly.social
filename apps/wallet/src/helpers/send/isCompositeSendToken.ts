import { isNativeTokenAddress } from '@dimensiondev/web3/utils/isZeroAddress';

import type { Token } from '#/providers/types/Transfer.js';

/**
 * Whether a Predictions/Perps send can deliver this token. Leg B reads the ERC-20/SPL
 * balance the withdraw delivered and may spend all of it, so a native token (no
 * `balanceOf`, and nothing left over for gas) would always strand after the withdraw.
 */
export function isCompositeSendToken(token: Pick<Token, 'id'>): boolean {
    return !isNativeTokenAddress(String(token.id));
}
