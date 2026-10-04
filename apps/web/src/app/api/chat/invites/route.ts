import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod';

import {
    canInviteToChat,
    CHAT_INVITES_REDIS_KEY,
    type ChatInvite,
    FIREFLY_UID_PATTERN,
} from '#/helpers/chatInvites.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { redisReader, redisWriter } from '#/libs/Redis.js';
import { getFireflyUidFromAuthorization } from '#/providers/firefly/endpoint/getFireflyUidFromAuthorization.js';

const BodySchema = z.object({
    inviterUid: z.string().regex(FIREFLY_UID_PATTERN),
    inviteeFid: z.string().regex(FIREFLY_UID_PATTERN).optional(),
});

// Only the hard-coded whitelist may list invites.
export const GET = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const uid = await getFireflyUidFromAuthorization(request.headers.get('authorization'));
    if (!canInviteToChat(uid)) return createErrorResponseJson('Forbidden.', { status: 403 });

    const invites = (await redisReader.hgetall<Record<string, ChatInvite>>(CHAT_INVITES_REDIS_KEY)) ?? {};
    return createSuccessResponseJson(
        Object.entries(invites).map(([inviteeUid, invite]) => ({ inviteeUid, ...invite })),
    );
});

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const inviteeUid = await getFireflyUidFromAuthorization(request.headers.get('authorization'));
    const { inviterUid, inviteeFid } = await getJsonBodyWithZodSchema(request, BodySchema);
    if (!canInviteToChat(inviterUid)) return createErrorResponseJson('Invalid inviter.', { status: 403 });

    const invite: ChatInvite = { inviterUid, inviteeFid, createdAt: Date.now() };
    // Keep the first inviter when an invitee accepts more than one link.
    await redisWriter.hsetnx(CHAT_INVITES_REDIS_KEY, inviteeUid, invite);
    return createSuccessResponseJson({ inviteeUid });
});
