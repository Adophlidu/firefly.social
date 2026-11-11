import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { KeyType } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { MalformedRequestError } from '#/constants/error.js';
import { redisReader, redisWriter } from '#/libs/Redis.js';
import { verifyTwitterSessionPayload } from '#/providers/twitter/verifySessionPayload.js';

export interface SessionPayload {
    clientId: string;
    accessToken: string;
    accessTokenSecret: string;
    consumerKey: string;
    consumerSecret: string;
}

// Refreshed on every verified record, so only consumer keys nobody has signed in with for a year expire.
const CONSUMER_SECRET_TTL_SECONDS = 365 * 24 * 60 * 60;

export class TwitterSessionPayload {
    static async recordPayload(payload: SessionPayload) {
        // The internal app's secret is substituted from env by revealPayload and never stored;
        // metrics backups carry the hidden marker for it.
        if (payload.consumerKey === envs.internal.TWITTER_CLIENT_ID) return payload;
        if (payload.consumerSecret === HIDDEN_SECRET) throw new Error('Cannot record hidden secret');
        if (payload.consumerSecret === envs.internal.TWITTER_CLIENT_SECRET)
            throw new Error('Cannot record internal secret');

        // hsetnx is first-write-wins, so an unverified write could poison another user's consumer key.
        if (!(await verifyTwitterSessionPayload(payload))) throw new MalformedRequestError('Invalid X credentials');

        // save the consumer secret to KV
        await redisWriter.hsetnx(KeyType.ConsumerSecret, payload.consumerKey, payload.consumerSecret);
        // Field-level expiry needs Redis >= 7.4 (HEXPIRE); the record must not fail where it is unsupported.
        await runInSafeAsync(() =>
            redisWriter.hexpire(KeyType.ConsumerSecret, payload.consumerKey, CONSUMER_SECRET_TTL_SECONDS),
        );

        return payload;
    }

    static async concealPayload(payload: SessionPayload) {
        if (payload.consumerSecret === HIDDEN_SECRET) return payload;

        // override the real consumer secret
        payload.consumerSecret = HIDDEN_SECRET;
        return payload;
    }

    static async revealPayload(payload: SessionPayload) {
        if (payload.consumerSecret !== HIDDEN_SECRET) return payload;

        if (payload.consumerKey === envs.internal.TWITTER_CLIENT_ID) {
            payload.consumerSecret = envs.internal.TWITTER_CLIENT_SECRET;
        } else {
            const secret = await redisReader.hget<string>(KeyType.ConsumerSecret, payload.consumerKey);
            if (!secret) throw new Error('Consumer secret not found');

            payload.consumerSecret = secret;
        }

        return payload;
    }
}
