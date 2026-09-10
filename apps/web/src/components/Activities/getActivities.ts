import type { ArticlePlatform } from '@dimensiondev/enums';
import { ActivitiesPlatform, Source } from '@dimensiondev/enums';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { compact } from 'lodash-es';

import { resolveArticlePlatform } from '#/components/Activities/resolveArticlePlatform.js';
import { discoverArticlesByAddress } from '#/providers/firefly/article/discoverArticlesByAddress.js';
import { getFollowingSnapshotActivity } from '#/providers/firefly/endpoint/getFollowingSnapshotActivity.js';
import {
    type DiscoverArticleLanguage,
    getDiscoverArticlesFeed,
} from '#/providers/firefly/feed/getDiscoverArticlesFeed.js';
import { getDiscoverSnapshotFeed } from '#/providers/firefly/feed/getDiscoverSnapshotFeed.js';
import { getFollowingArticlesFeed } from '#/providers/firefly/feed/getFollowingArticlesFeed.js';
import { getFollowingSnapshotFeed } from '#/providers/firefly/feed/getFollowingSnapshotFeed.js';
import type { Article } from '#/providers/types/Article.js';
import type { ActivitiesItem, FollowingSnapshotActivity } from '#/providers/types/Firefly.js';

function createActivitiesFetcher(
    fetchArticles: (
        indicator?: PageIndicator,
        platform?: ArticlePlatform[],
        signal?: AbortSignal,
        options?: { language?: DiscoverArticleLanguage; withSession?: boolean },
    ) => Promise<Pageable<Article, PageIndicator>>,
    fetchSnapshots: (
        indicator?: PageIndicator,
        signal?: AbortSignal,
        options?: { withSession?: boolean },
    ) => Promise<Pageable<FollowingSnapshotActivity, PageIndicator>>,
) {
    return async function fetchActivities(
        source: ActivitiesItem['source'],
        platforms?: ActivitiesPlatform[],
        pageParam?: string,
        options?: {
            indicator?: PageIndicator;
            language?: DiscoverArticleLanguage;
            signal?: AbortSignal;
            withSession?: boolean;
        },
    ) {
        const indicator = options?.indicator ?? createIndicator(undefined, pageParam);

        switch (source) {
            case Source.Article: {
                const articlePlatforms = platforms?.length
                    ? compact(
                          platforms.flatMap((x) => {
                              const platform = resolveArticlePlatform(x);
                              // When Paragraph is selected, also include Mirror (Mirror merged into Paragraph)
                              if (x === ActivitiesPlatform.Paragraph) {
                                  return [platform, resolveArticlePlatform(ActivitiesPlatform.Mirror)];
                              }
                              return platform;
                          }),
                      )
                    : undefined;

                if (articlePlatforms?.length === 0) {
                    return createPageable([], indicator);
                }

                const result = await fetchArticles(indicator, articlePlatforms, options?.signal, {
                    language: options?.language,
                    withSession: options?.withSession,
                });
                return {
                    ...result,
                    data: result.data.map((item) => ({
                        source,
                        data: item,
                        id: item.id,
                        timestamp: new Date(item.timestamp).getTime(),
                    })),
                };
            }
            case Source.DAOs: {
                if (platforms?.length && !platforms.includes(ActivitiesPlatform.Snapshot)) {
                    return createPageable([], indicator);
                }

                const result = await fetchSnapshots(indicator, options?.signal, {
                    withSession: options?.withSession,
                });
                return {
                    ...result,
                    data: result.data.map((item) => ({
                        source,
                        data: item,
                        id: item.id,
                        timestamp: item.timestamp,
                    })),
                };
            }
            default:
                safeUnreachable(source);
                return createPageable([], indicator);
        }
    };
}

export const getFollowingActivities = createActivitiesFetcher(
    (indicator, platforms, signal) => getFollowingArticlesFeed(indicator, platforms, signal),
    (indicator, signal) => getFollowingSnapshotFeed({ indicator, signal }),
);

export const getForYouActivities = createActivitiesFetcher(
    (indicator, platforms, signal, options) => getDiscoverArticlesFeed(indicator, platforms, signal, options),
    (indicator, signal, options) => getDiscoverSnapshotFeed(indicator, signal, options),
);

export function getProfileActivities(
    source: ActivitiesItem['source'],
    addresses: string[],
    platforms: ActivitiesPlatform[],
    pageParam?: string,
) {
    return createActivitiesFetcher(
        (indicator, platform) => discoverArticlesByAddress(addresses, indicator, platform),
        (indicator) =>
            getFollowingSnapshotActivity({
                indicator,
                walletAddresses: addresses,
            }),
    )(source, platforms || [], pageParam);
}
