import type { GachaQuantity } from '@dimensiondev/renaiss/constants';
import type { GachaPullPrepareResponse } from '@dimensiondev/renaiss/types';

import { renaissPost } from '#/providers/firefly/cards/renaissRequest.js';

/** Quotes a pull. The result goes to `streamGachaPull` unmodified; the client never signs it. */
export function prepareGachaPull({ packSlug, quantity }: { packSlug: string; quantity: GachaQuantity }) {
    return renaissPost<GachaPullPrepareResponse>('gacha/pull/prepare', { packSlug, quantity });
}
