import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { envs } from '@dimensiondev/envs/web';

import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';
import { verifyTwitterSessionPayload } from '#/providers/twitter/verifySessionPayload.js';

/**
 * The consumer secret written into an X metrics backup, which its owner can download and decrypt.
 * The internal app's secret never goes in (restore substitutes it from env). A custom app's
 * secret goes in only once X confirms the caller's token pair for that app; otherwise null.
 */
export async function getMetricsConsumerSecret(payload: SessionPayload): Promise<string | null> {
    if (payload.consumerKey === envs.internal.TWITTER_CLIENT_ID) return HIDDEN_SECRET;
    if (payload.consumerSecret === envs.internal.TWITTER_CLIENT_SECRET) return null;
    return (await verifyTwitterSessionPayload(payload)) ? payload.consumerSecret : null;
}
