import type { GachaPullSession } from '@dimensiondev/renaiss/types';

import { renaissGet } from '#/providers/firefly/cards/renaissRequest.js';

/** The state of a submitted pull (JWT). `network` is appended, which testnet sessions require. */
export function getGachaPullSession(sessionId: string, signal?: AbortSignal) {
    return renaissGet<GachaPullSession>('gacha/pull/sessions/:sessionId', { sessionId }, { withSession: true, signal });
}
