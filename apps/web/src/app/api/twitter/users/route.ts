import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { NextRequest } from 'next/server.js';
import { z } from 'zod/v3';

import { TWITTER_HANDLE_REGEX } from '#/constants/regexp.js';
import { TWITTER_USER_OPTIONS } from '#/constants/twitter.js';
import { getJsonBodyWithZodSchema } from '#/helpers/getJsonBodyWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

// Exactly one of the two is expected; `usernames` wins when both are sent.
const BodySchema = z.object({
    ids: z.array(z.string()).min(1).max(100, 'Maximum 100 ids allowed').optional(),
    usernames: z
        .array(z.string().regex(TWITTER_HANDLE_REGEX, 'Invalid username'))
        .min(1)
        .max(100, 'Maximum 100 usernames allowed')
        .optional(),
});

export const POST = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request: NextRequest) => {
        const { ids, usernames } = await getJsonBodyWithZodSchema(request, BodySchema);
        if (!ids && !usernames) return createErrorResponseJson('ids or usernames is required', { status: 400 });

        const client = await createTwitterClientV2();
        const { data, errors } = usernames
            ? await client.v2.usersByUsernames(usernames, { ...TWITTER_USER_OPTIONS })
            : await client.v2.users(ids ?? [], { ...TWITTER_USER_OPTIONS });
        if (errors?.length) logger.error('[twitter] v2.users', errors);

        // X omits `data` when none of the requested users resolve.
        return createSuccessResponseJson(data ?? []);
    },
);
