import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import type { InlineErrorV2 } from 'twitter-api-v2';
import { z } from 'zod/v3';

import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { createTwitterErrorResponseJSON } from '#/providers/twitter/createTwitterErrorResponse.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

type TwitterV2Client = Awaited<ReturnType<typeof createTwitterClientV2>>['v2'];

interface TwitterActionResult {
    data?: unknown;
    errors?: InlineErrorV2[];
}

interface TwitterActionRouteOptions {
    /** Name of the dynamic route segment, e.g. `'postId'` or `'targetId'`. */
    param: string;
    /** The twitter-api-v2 call, given the authed client, the viewer id and the route param. */
    action: (v2: TwitterV2Client, selfId: string, id: string) => Promise<TwitterActionResult>;
    /** Log prefix for failures, e.g. `'[twitter] v2.like'`. */
    logTag: string;
    /** Respond with the SDK payload instead of `true`. */
    respondWithData?: boolean;
    /** Treat a matching error batch as success (e.g. "already retweeted"). */
    tolerate?: (errors: InlineErrorV2[]) => boolean;
}

/**
 * Most `/api/twitter/*` action routes are the same shape: resolve the OAuth 1.0a
 * user client, read the viewer id via `v2.me()`, run one `v2.*` call for the
 * `[postId]` / `[targetId]` segment, and surface its errors. This builds that route.
 */
export function createTwitterActionRoute({
    param,
    action,
    logTag,
    respondWithData = false,
    tolerate,
}: TwitterActionRouteOptions) {
    const schema = z.object({ [param]: z.string() });

    return compose(
        withTwitterRequestErrorHandler,
        withRequestErrorHandler({ throwError: true }),
        async (request, context) => {
            const params = await getParamsWithZodSchema(schema, context);

            const client = await createTwitterClientV2();
            const { data: me, errors } = await client.v2.me();
            if (errors?.length) {
                logger.error('[twitter] v2.me', errors);
                return createTwitterErrorResponseJSON(errors);
            }

            const { data, errors: actionErrors } = await action(client.v2, me.id, params[param]);
            if (actionErrors?.length && !tolerate?.(actionErrors)) {
                logger.error(logTag, actionErrors);
                return createTwitterErrorResponseJSON(actionErrors);
            }

            return createSuccessResponseJson(respondWithData ? data : true);
        },
    );
}
