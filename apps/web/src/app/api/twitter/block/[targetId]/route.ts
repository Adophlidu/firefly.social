import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { z } from 'zod';

import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { createTwitterErrorResponseJSON } from '#/providers/twitter/createTwitterErrorResponse.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

const ParamsSchema = z.object({ targetId: z.string() });

export const POST = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request, context) => {
        const { targetId } = await getParamsWithZodSchema(ParamsSchema, context);
        const client = await createTwitterClientV2();
        const { data: me, errors } = await client.v2.me();
        if (errors?.length) {
            logger.error('[twitter] v2.me', errors);
            return createTwitterErrorResponseJSON(errors);
        }

        const { data, errors: blockErrors } = await client.v2.block(me.id, targetId);
        if (blockErrors?.length) {
            logger.error('[twitter] v2.block', blockErrors);
            return createTwitterErrorResponseJSON(blockErrors);
        }

        return createSuccessResponseJson(data);
    },
);

export const DELETE = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request, context) => {
        const { targetId } = await getParamsWithZodSchema(ParamsSchema, context);
        const client = await createTwitterClientV2();
        const { data: me, errors } = await client.v2.me();
        if (errors?.length) {
            logger.error('[twitter] v2.me', errors);
            return createTwitterErrorResponseJSON(errors);
        }

        const { data, errors: unblockErrors } = await client.v2.unblock(me.id, targetId);
        if (unblockErrors?.length) {
            logger.error('[twitter] v2.unblock', unblockErrors);
            return createTwitterErrorResponseJSON(unblockErrors);
        }

        return createSuccessResponseJson(data);
    },
);
