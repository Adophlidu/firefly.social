import type { BuybackAuthorization, GachaBuybackResponse } from '@dimensiondev/renaiss/types';

import { renaissPost, withPrivyCodeHash } from '#/providers/firefly/cards/renaissRequest.js';

/**
 * Accepts the instant buyback of an offer (`cardPackId` = `offer.packId`). The backend searches only
 * the first 20 offers, so refresh them right before submitting. A hosted EOA submission: sent once, and a
 * user with a payment PIN must send its hash (`withWalletPinCode`), or the backend answers 2653.
 */
export function submitBuyback(
    { cardPackId, buybackAuth }: { cardPackId: string; buybackAuth: BuybackAuthorization },
    privyCodeHash?: string,
) {
    return renaissPost<GachaBuybackResponse>(
        'gacha/buyback',
        { cardPackId, buybackAuth, ...withPrivyCodeHash(privyCodeHash) },
        { singleShot: true },
    );
}
