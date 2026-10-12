import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { CHAT_INVITES_REDIS_KEY, CHAT_WHITELIST_REDIS_KEY, isHardcodedChatWhitelisted } from '#/helpers/chatAccess.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { redisReader } from '#/libs/Redis.js';
import { getFireflyUidFromAuthorization } from '#/providers/firefly/endpoint/getFireflyUidFromAuthorization.js';

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const uid = await getFireflyUidFromAuthorization(request.headers.get('authorization'));
    if (isHardcodedChatWhitelisted(uid)) return createSuccessResponseJson({ whitelisted: true });

    const [redeemed, invited] = await Promise.all([
        redisReader.hexists(CHAT_WHITELIST_REDIS_KEY, uid),
        redisReader.hexists(CHAT_INVITES_REDIS_KEY, uid),
    ]);
    return createSuccessResponseJson({ whitelisted: redeemed === 1 || invited === 1 });
});
