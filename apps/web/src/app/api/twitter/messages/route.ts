import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { UnauthorizedError } from '@dimensiondev/utils/error';
import type { NextRequest } from 'next/server.js';

import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { createTwitterSessionAfterLogin } from '#/providers/twitter/createTwitterSessionPayload.js';
import { getWebhookMessagesByUserId } from '#/providers/twitter/getWebhookMessagesByUserId.js';
import { resolveTwitterUserId } from '#/providers/twitter/resolveTwitterUserId.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';
import { Pageable } from '#/schemas/Pageable.js';

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request: NextRequest) => {
        const { cursor, limit } = getSearchParamsWithZodSchema(request, Pageable);

        // The mailbox belongs to the owner of the caller's own credentials; the caller does not pick
        // the id. Read it off the payload rather than v2.me(), which X caps at 75 calls / 15 min per
        // user and notifications are polled.
        const payload = await createTwitterSessionAfterLogin();
        const userId = payload ? resolveTwitterUserId(payload) : null;
        if (!userId) throw new UnauthorizedError();

        const result = await getWebhookMessagesByUserId(userId, {
            cursor: cursor && !Number.isNaN(+cursor) ? Number(cursor) : undefined,
            size: limit,
        });

        return createSuccessResponseJson(result);
    },
);
