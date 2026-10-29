import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';
import { z } from 'zod/v3';

import { TWITTER_TIMELINE_OPTIONS } from '#/constants/twitter.js';
import { getParamsWithZodSchema } from '#/helpers/getParamsWithZodSchema.js';
import { patchTweetsClientToFirefly } from '#/helpers/patchPostClientToFirefly.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { attachRetweetedStatusToTweets } from '#/providers/twitter/attachRetweetedStatusToTweets.js';
import { createTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';

const ParamsSchema = z.object({
    tweetIds: z.string().transform((val) => val.split(',').filter(Boolean)),
});

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request, context) => {
        const { tweetIds } = await getParamsWithZodSchema(ParamsSchema, context);

        const client = await createTwitterClientV2();
        const result = await client.v2.tweets(tweetIds, TWITTER_TIMELINE_OPTIONS);
        await attachRetweetedStatusToTweets(client, result.data, result.includes);
        result.data = await patchTweetsClientToFirefly(result.data);
        return createSuccessResponseJson(result);
    },
);
