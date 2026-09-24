import { ApiResponseError, TwitterApi } from 'twitter-api-v2';

import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';

/**
 * Proves the caller holds working OAuth 1.0a credentials by asking X who they belong to.
 * Resolves false when X rejects them; other failures (network, rate limit) propagate so a
 * transient outage is not mistaken for revoked credentials.
 */
export async function verifyTwitterSessionPayload(payload: SessionPayload) {
    const client = new TwitterApi({
        appKey: payload.consumerKey,
        appSecret: payload.consumerSecret,
        accessToken: payload.accessToken,
        accessSecret: payload.accessTokenSecret,
    });

    try {
        const { data, errors } = await client.v2.me();
        return !errors?.length && !!data?.id;
    } catch (error) {
        if (error instanceof ApiResponseError && error.isAuthError) return false;
        throw error;
    }
}
