import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';

import { canInviteToChat, CHAT_INVITES_REDIS_KEY, getChatInvitePath } from '#/helpers/chatInvites.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { redisReader } from '#/libs/Redis.js';
import { getFireflyUidFromAuthorization } from '#/providers/firefly/endpoint/getFireflyUidFromAuthorization.js';

export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const uid = await getFireflyUidFromAuthorization(request.headers.get('authorization'));
    const canInvite = canInviteToChat(uid);
    const whitelisted = canInvite || (await redisReader.hexists(CHAT_INVITES_REDIS_KEY, uid)) === 1;
    return createSuccessResponseJson({ whitelisted, invitePath: canInvite ? getChatInvitePath(uid) : null });
});
