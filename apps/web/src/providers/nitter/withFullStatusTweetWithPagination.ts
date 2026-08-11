import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';

import { patchPostsClientToFirefly } from '#/helpers/patchPostClientToFirefly.js';
import { formatTwitterPostFromNitter } from '#/providers/nitter/formatTwitterPostFromNitter.js';
import { withFullStatusTimeline } from '#/providers/nitter/withFullStatusTimeline.js';
import { twitterSessionHolder } from '#/providers/twitter/SessionHolder.js';
import type { Pagination, Tweet } from '#/providers/types/Nitter.js';

export async function withFullStatusTweetWithPagination(
    timeline: Tweet[],
    pagination: Pagination,
    indicator?: PageIndicator,
) {
    timeline = timeline.flat();
    if (twitterSessionHolder.session) {
        const data = await runInSafeAsync(() => withFullStatusTimeline(timeline));
        if (data) {
            return createPageable(
                await patchPostsClientToFirefly(data),
                createIndicator(indicator),
                pagination.bottom ? createNextIndicator(indicator, pagination.bottom) : undefined,
            );
        }
    }
    const data = await patchPostsClientToFirefly(timeline.map((tweet) => formatTwitterPostFromNitter(tweet)));
    return createPageable(
        data,
        createIndicator(indicator),
        pagination.bottom ? createNextIndicator(indicator, pagination.bottom) : undefined,
    );
}
