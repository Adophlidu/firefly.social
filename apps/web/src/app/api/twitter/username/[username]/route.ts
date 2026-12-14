import { compose } from '@dimensiondev/utils/compose';
import { createErrorResponseJson, createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { z } from 'zod/v3';

import { TWITTER_HANDLE_REGEX } from '#/constants/regexp.js';
import { TWITTER_USER_OPTIONS } from '#/constants/twitter.js';
import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { createTwitterErrorResponseJSON } from '#/providers/twitter/createTwitterErrorResponse.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

const ParamsSchema = z.object({ username: z.string() });

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request, context) => {
        const { username } = await getParamsWithZodSchema(ParamsSchema, context);
        if (!TWITTER_HANDLE_REGEX.test(username)) {
            return createErrorResponseJson(`Not Found Error: Could not find user with username: [${username}].`, {
                status: 404,
            });
        }

        const client = await createTwitterClientV2();
        const { data, errors } = await client.v2.userByUsername(username, {
            ...TWITTER_USER_OPTIONS,
        });
        if (errors?.length) {
            logger.error('[twitter] v2.userByUsername', errors);
            if (!data) return createTwitterErrorResponseJSON(errors);
        }

        return createSuccessResponseJson(data);
    },
);
