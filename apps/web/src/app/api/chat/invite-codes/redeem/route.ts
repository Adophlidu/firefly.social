import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod';

import {
    CHAT_INVITE_CODE_MAX_LENGTH,
    CHAT_WHITELIST_REDIS_KEY,
    type ChatWhitelistEntry,
    normalizeChatInviteCode,
} from '#/helpers/chatAccess.js';
import { isValidChatInviteCode } from '#/helpers/chatInviteCode.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { redisWriter } from '#/libs/Redis.js';
import { getFireflyUidFromAuthorization } from '#/providers/firefly/endpoint/getFireflyUidFromAuthorization.js';

const BodySchema = z.object({
    code: z.string().transform(normalizeChatInviteCode).pipe(z.string().min(1).max(CHAT_INVITE_CODE_MAX_LENGTH)),
});

export const POST = compose(withRequestErrorHandler(), async (request: NextRequest) => {
    const uid = await getFireflyUidFromAuthorization(request.headers.get('authorization'));
    const { code } = await getJsonBodyWithZodSchema(request, BodySchema);
    if (!isValidChatInviteCode(code)) return createSuccessResponseJson({ redeemed: false });

    const entry: ChatWhitelistEntry = { code, redeemedAt: Date.now() };
    // Keep the first redemption when an account redeems again.
    await redisWriter.hsetnx(CHAT_WHITELIST_REDIS_KEY, uid, entry);
    return createSuccessResponseJson({ redeemed: true });
});
