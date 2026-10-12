import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { CHAT_WAITLIST_REDIS_KEY, type ChatWaitlistEntry, resolveChatWaitlistSocials } from '#/helpers/chatAccess.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { redisWriter } from '#/libs/Redis.js';
import { getFireflyAccountFromAuthorization } from '#/providers/firefly/endpoint/getFireflyUidFromAuthorization.js';

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const { uid, connections } = await getFireflyAccountFromAuthorization(request.headers.get('authorization'));

    const entry: ChatWaitlistEntry = { appliedAt: Date.now(), socials: resolveChatWaitlistSocials(connections) };
    // A repeat request keeps the original application.
    const created = await redisWriter.hsetnx(CHAT_WAITLIST_REDIS_KEY, uid, entry);
    return createSuccessResponseJson({ joined: created === 1 });
});
