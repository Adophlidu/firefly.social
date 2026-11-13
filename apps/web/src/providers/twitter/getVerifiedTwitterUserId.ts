import { KeyType } from '@dimensiondev/enums';
import { ApiResponseError, TwitterApi } from 'twitter-api-v2';
import { sha256, stringToHex } from 'viem';

import { memoizeWithRedis } from '#/helpers/memoizeWithRedis.js';
import type { SessionPayload } from '#/providers/twitter/SessionPayload.js';

type Credentials = Pick<SessionPayload, 'consumerKey' | 'consumerSecret' | 'accessToken' | 'accessTokenSecret'>;

const memoizedTwitterUserId = memoizeWithRedis(
    async (payload: Credentials): Promise<string | null> => {
        const client = new TwitterApi({
            appKey: payload.consumerKey,
            appSecret: payload.consumerSecret,
            accessToken: payload.accessToken,
            accessSecret: payload.accessTokenSecret,
        });

        try {
            const { data } = await client.v2.me();
            return data?.id ?? null;
        } catch (error) {
            if (error instanceof ApiResponseError && error.isAuthError) return null;
            throw error;
        }
    },
    {
        key: KeyType.VerifiedTwitterUserId,
        // Hash so raw tokens never become Redis field names.
        resolver: (payload) =>
            sha256(
                stringToHex(
                    [payload.consumerKey, payload.consumerSecret, payload.accessToken, payload.accessTokenSecret].join(
                        ':',
                    ),
                ),
            ),
    },
);

/**
 * The X user id the OAuth 1.0a credentials belong to, as X reports it. `clientId` and the access
 * token prefix are both caller-supplied, so neither is trusted. Cached per credential set because
 * v2.me() is capped at 75 calls / 15 min per user. Null when X rejects the credentials.
 */
export function getVerifiedTwitterUserId(payload: Credentials): Promise<string | null> {
    return memoizedTwitterUserId(payload);
}
