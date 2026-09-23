import type { ArticlePlatform } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import urlcat from 'urlcat';

import { formatArticleFromFirefly } from '#/helpers/formatArticleFromFirefly.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { GetFollowingArticlesResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

/**
 * Following Articles feed. Replaces getFollowingArticles (POST /v1/timeline/articles)
 * with POST /v2/feed/following/articles.
 */
export async function getFollowingArticlesFeed(
    indicator?: PageIndicator,
    platforms?: ArticlePlatform[],
    signal?: AbortSignal,
) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/following/articles');
    const response = await fireflySessionHolder.fetchWithSession<GetFollowingArticlesResponse>(url, {
        method: 'POST',
        signal,
        body: JSON.stringify({
            size: 20,
            platform: platforms ? platforms.join(',') : undefined,
            cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
        }),
    });

    const data = resolveFireflyResponseData(response);

    const articles = data.result.map(formatArticleFromFirefly);

    return createPageable(
        articles,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, `${data.cursor}`) : undefined,
    );
}
