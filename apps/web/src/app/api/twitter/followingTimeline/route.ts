import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';

import { TWITTER_TIMELINE_OPTIONS } from '#/constants/twitter.js';
import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { patchTweetsClientToFirefly } from '#/helpers/patchPostClientToFirefly.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { attachRetweetedStatusToTweets } from '#/providers/twitter/attachRetweetedStatusToTweets.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';
import { Pageable } from '#/schemas/Pageable.js';

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request) => {
        const { cursor, limit } = getSearchParamsWithZodSchema(request, Pageable);

        const client = await createTwitterClientV2();
        const { data: result, errors } = await client.v2.homeTimeline({
            ...TWITTER_TIMELINE_OPTIONS,
            pagination_token: cursor,
            max_results: limit,
        });

        if (errors?.length) logger.error('[twitter] v2.homeTimeline', errors);

        try {
            await attachRetweetedStatusToTweets(client, result.data, result.includes);
        } catch (error) {
            logger.error('[twitter] attach retweeted status', error);
        }

        result.data = await patchTweetsClientToFirefly(result.data);
        return createSuccessResponseJson(result);
    },
);
