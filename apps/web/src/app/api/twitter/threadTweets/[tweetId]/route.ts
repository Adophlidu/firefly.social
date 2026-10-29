import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { z } from 'zod/v3';

import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { getThreadTweets } from '#/helpers/getThreadTweets.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { attachRetweetedStatusToTweets } from '#/providers/twitter/attachRetweetedStatusToTweets.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { tweetV2ToPost } from '#/providers/twitter/formatTwitterPost.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

const ParamsSchema = z.object({ tweetId: z.string() });

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request, context) => {
        const { tweetId } = await getParamsWithZodSchema(ParamsSchema, context);

        const client = await createTwitterClientV2();
        const { data, includes, errors } = await getThreadTweets(client, tweetId);
        if (errors?.length) logger.error('[twitter] v2.tweets', errors);
        await attachRetweetedStatusToTweets(client, data, includes);

        return createSuccessResponseJson(data.map((tweet) => tweetV2ToPost(tweet, includes)));
    },
);
