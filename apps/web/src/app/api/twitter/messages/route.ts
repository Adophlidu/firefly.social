import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { UnauthorizedError } from '@dimensiondev/utils/error';
import type { NextRequest } from 'next/server.js';

import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { createTwitterSessionAfterLogin } from '#/providers/twitter/createTwitterSessionPayload.js';
import { getVerifiedTwitterUserId } from '#/providers/twitter/getVerifiedTwitterUserId.js';
import { getWebhookMessagesByUserId } from '#/providers/twitter/getWebhookMessagesByUserId.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';
import { Pageable } from '#/schemas/Pageable.js';

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request: NextRequest) => {
        const { cursor, limit } = getSearchParamsWithZodSchema(request, Pageable);

        // The mailbox belongs to whoever X says owns the caller's credentials, never an id the caller sends.
        const payload = await createTwitterSessionAfterLogin();
        const userId = payload ? await getVerifiedTwitterUserId(payload) : null;
        if (!userId) throw new UnauthorizedError();

        const result = await getWebhookMessagesByUserId(userId, {
            cursor: cursor && !Number.isNaN(+cursor) ? Number(cursor) : undefined,
            size: limit,
        });

        return createSuccessResponseJson(result);
    },
);
