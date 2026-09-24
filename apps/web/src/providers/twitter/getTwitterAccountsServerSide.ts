import { HIDDEN_SECRET } from '@dimensiondev/constants/static';
import { KeyType } from '@dimensiondev/enums';
import { compact } from 'lodash-es';

import { redisReader } from '#/libs/Redis.js';
import { verifyTwitterSessionPayload } from '#/providers/twitter/verifySessionPayload.js';
import type { SocialAccountTwitter } from '#/types/sync.js';

/**
 * Fills in the consumer secret for each X account in a desktop-sync payload.
 *
 * The caller names the consumer key, and consumer keys are visible to every client, so the
 * secret is only inserted once X confirms the caller holds a working token pair for that app.
 * An account whose credentials X rejects, or that cannot be verified, is dropped instead.
 */
export async function getTwitterAccountsServerSide(accounts: SocialAccountTwitter[]): Promise<SocialAccountTwitter[]> {
    const promises = await Promise.allSettled(
        accounts.map(async (account) => {
            if (account.consumerKeySecret && account.consumerKeySecret !== HIDDEN_SECRET) return account;
            const secret = await redisReader.hget<string>(KeyType.ConsumerSecret, account.consumerKey);
            if (!secret) return null;

            const verified = await verifyTwitterSessionPayload({
                clientId: account.user_id,
                consumerKey: account.consumerKey,
                consumerSecret: secret,
                accessToken: account.accessToken,
                accessTokenSecret: account.accessTokenSecret,
            });
            if (!verified) return null;

            return { ...account, consumerKeySecret: secret };
        }),
    );
    return compact(promises.filter((p) => p.status === 'fulfilled').map((p) => p.value));
}
