import { ArticlePlatform, Locale } from '@dimensiondev/enums';
import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import urlcat from 'urlcat';

import { formatArticleFromFirefly } from '#/helpers/formatArticleFromFirefly.js';
import { getLocalFromClientCookies } from '#/helpers/getCookies.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { DiscoverArticlesResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

const defaultPlatforms = [ArticlePlatform.Paragraph, ArticlePlatform.Mirror, ArticlePlatform.Matters];

export type DiscoverArticleLanguage = 'cn' | 'en';

interface DiscoverArticlesOptions {
    language?: DiscoverArticleLanguage;
    withSession?: boolean;
}

/**
 * Discover Articles feed. Replaces discoverArticles (GET /v2/discover/articles/timeline_v2)
 * with GET /v2/feed/discover/articles.
 */
export async function getDiscoverArticlesFeed(
    indicator?: PageIndicator,
    platforms = defaultPlatforms,
    signal?: AbortSignal,
    options?: DiscoverArticlesOptions,
) {
    const userLocale = options?.language ? undefined : getLocalFromClientCookies();
    const languageParam =
        options?.language ?? (userLocale === Locale.zhHans || userLocale === Locale.zhHant ? 'cn' : 'en');

    const platform =
        platforms && platforms.length > 0
            ? platforms.join(',')
            : defaultPlatforms
                  .filter((x) =>
                      languageParam === 'cn' ? x !== ArticlePlatform.Matters : x !== ArticlePlatform.Mirror,
                  )
                  .join(',');
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/discover/articles', {
        size: indicator?.size ?? 20,
        platform,
        cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
        language: languageParam,
    });

    const response = await fireflySessionHolder.fetch<DiscoverArticlesResponse>(
        url,
        { signal },
        {
            withSession: options?.withSession,
        },
    );

    const data = resolveFireflyResponseData(response);
    const articles = data.result.map(formatArticleFromFirefly);

    return createPageable(
        articles,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, `${data.cursor}`) : undefined,
    );
}
