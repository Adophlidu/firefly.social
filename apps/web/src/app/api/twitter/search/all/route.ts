import { compose } from '@dimensiondev/utils/compose';
import { createSuccessResponseJson } from '@dimensiondev/utils/createResponseJson';

import { TWITTER_TIMELINE_OPTIONS } from '#/constants/twitter.js';
import { getSearchParamsWithZodSchema } from '#/helpers/getSearchParamsWithZodSchema.js';
import { patchTweetsClientToFirefly } from '#/helpers/patchPostClientToFirefly.js';
import { withRequestErrorHandler } from '#/helpers/withRequestErrorHandler.js';
import { logger } from '#/libs/Logger.js';
import { attachRetweetedStatusToTweets } from '#/providers/twitter/attachRetweetedStatusToTweets.js';
import { createAppOnlyTwitterClientV2 } from '#/providers/twitter/createTwitterClientV2.js';
import { createTwitterRetweetStatusClient } from '#/providers/twitter/createTwitterRetweetStatusClient.js';
import { resolveTwitterPaginationToken } from '#/providers/twitter/resolveTwitterPaginationToken.js';
import {
    isReferencedTweetNotFoundError,
    withoutReferencedTweetExpansions,
} from '#/providers/twitter/twitterV2ErrorUtils.js';
import { withTwitterRequestErrorHandler } from '#/providers/twitter/withTwitterRequestErrorHandler.js';
import { SearchPageable } from '#/schemas/Pageable.js';

function removeUnknownOperator(query: string) {
    let result = query.trimStart();

    while (/^[`~!%^&*()_+<>?:{},./;'[\]]/im.test(result)) {
        result = result.slice(1);
    }

    // X rejects a query with an unclosed quote, so keep quotes only when they pair up.
    if ((result.match(/"/g)?.length ?? 0) % 2 !== 0) {
        result = result.replaceAll('"', '');
    }

    return result;
}

// Without start_time, full-archive search only covers the last 30 days.
// 2006-03-21 is the date of the first post on X.
const SEARCH_ALL_START_TIME = '2006-03-21T00:00:00Z';

export const GET = compose(
    withTwitterRequestErrorHandler,
    withRequestErrorHandler({ throwError: true }),
    async (request) => {
        const { cursor, limit, query } = getSearchParamsWithZodSchema(request, SearchPageable);

        const client = await createAppOnlyTwitterClientV2();
        const rawQuery = removeUnknownOperator(query);
        const params = {
            ...TWITTER_TIMELINE_OPTIONS,
            start_time: SEARCH_ALL_START_TIME,
            next_token: resolveTwitterPaginationToken(cursor),
            max_results: limit,
        };

        let { data: result, errors } = await client.v2.searchAll(rawQuery, params);

        const referencedNotFoundErrors = errors?.filter(isReferencedTweetNotFoundError) ?? [];
        const otherErrors = errors?.filter((e) => !isReferencedTweetNotFoundError(e)) ?? [];

        // When referenced tweets are missing, Twitter may return only `errors` and omit `data`.
        // Retry once without referenced-tweet expansions so we can still return the primary tweets.
        if (!result && referencedNotFoundErrors.length && otherErrors.length === 0) {
            const fallbackParams = withoutReferencedTweetExpansions(params);
            const fallback = await client.v2.searchAll(rawQuery, fallbackParams);
            result = fallback.data;
            errors = fallback.errors ?? errors;
        }

        const finalReferencedNotFoundErrors = errors?.filter(isReferencedTweetNotFoundError) ?? [];
        const finalOtherErrors = errors?.filter((e) => !isReferencedTweetNotFoundError(e)) ?? [];

        if (finalOtherErrors.length) {
            logger.error('[twitter] v2.search', finalOtherErrors);
        } else if (finalReferencedNotFoundErrors.length) {
            logger.warn('[twitter] v2.search referenced tweet(s) missing (non-fatal)', finalReferencedNotFoundErrors);
        }

        const safeResult = result ?? { data: [] };
        try {
            const retweetStatusClient = await createTwitterRetweetStatusClient();
            await attachRetweetedStatusToTweets(retweetStatusClient, safeResult.data, safeResult.includes);
        } catch (error) {
            logger.error('[twitter] attach retweeted status (search)', error);
        }

        safeResult.data = await patchTweetsClientToFirefly(safeResult.data ?? []);
        return createSuccessResponseJson(safeResult);
    },
);
