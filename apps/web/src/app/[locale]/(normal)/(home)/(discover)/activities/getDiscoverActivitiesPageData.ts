import { ActivitiesPlatform, Source } from '@dimensiondev/enums';
import { getMultiInfiniteQueryPageableFetchOptions } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import {
    createIndicator,
    INITIAL_PAGEABLE_PARAM,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { cacheLife } from 'next/cache.js';

import { getForYouActivities } from '#/components/Activities/getActivities.js';
import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { compactArticleForPageTransfer } from '#/helpers/compactArticleForPageTransfer.js';
import {
    getHomeFeedCacheAge,
    getHomeFeedTelemetryTimestamp,
    HomeFeedProviderTimeoutError,
    recordHomeFeedServeTrace,
    traceHomeFeed,
} from '#/helpers/homeFeedTracing.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import type { DiscoverArticleLanguage } from '#/providers/firefly/article/discoverArticles.js';
import type { ActivitiesItem } from '#/providers/types/Firefly.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

export type DiscoverActivitiesInitialData = InfiniteData<Pageable<ActivitiesItem, PageIndicator>, string>;

interface CachedDiscoverActivitiesPageData {
    generatedAt: number;
    seed: HomeFeedSeed<DiscoverActivitiesInitialData>;
}

const HOME_ACTIVITIES_PAGE_SIZE = 10;

function compactActivityForPageTransfer(activity: ActivitiesItem): ActivitiesItem {
    if (activity.source === Source.Article) {
        const article = compactArticleForPageTransfer(activity.data);
        return {
            ...activity,
            data: {
                ...article,
                author: { ...article.author, isFollowing: false },
                followingSources: [],
                hasBookmarked: undefined,
                isLiked: undefined,
            },
        };
    }

    return {
        ...activity,
        data: {
            ...activity.data,
            author: { ...activity.data.author, isFollowing: false },
            hasBookmarked: false,
            isLiked: false,
        },
    };
}

function getActivitySources(platforms: readonly ActivitiesPlatform[]): Array<Source.Article | Source.DAOs> {
    const sources: Array<Source.Article | Source.DAOs> = [];
    if (platforms.some((platform) => platform !== ActivitiesPlatform.Snapshot)) sources.push(Source.Article);
    if (platforms.includes(ActivitiesPlatform.Snapshot)) sources.push(Source.DAOs);
    return sources;
}

async function getCachedDiscoverActivitiesPageData(
    selectedPlatforms: ActivitiesPlatform[],
    activePlatforms: ActivitiesPlatform[],
    language: DiscoverArticleLanguage,
): Promise<CachedDiscoverActivitiesPageData> {
    'use cache';

    return traceHomeFeed('home.feed.cache_fill', { route: 'activities' }, async (span) => {
        const sources = getActivitySources(activePlatforms);
        const providerPageSize = sources.length > 1 ? HOME_ACTIVITIES_PAGE_SIZE / 2 : HOME_ACTIVITIES_PAGE_SIZE;
        const requestPlatforms = selectedPlatforms.length ? activePlatforms : undefined;
        let successfulProviderCount = 0;
        const fetchOptions = getMultiInfiniteQueryPageableFetchOptions<
            ActivitiesItem,
            Pageable<ActivitiesItem, PageIndicator>
        >(
            ['activities', 'discover', selectedPlatforms, language],
            sources.map((source) => ({
                key: source,
                initialPageParam: createIndicator(undefined, INITIAL_PAGEABLE_PARAM, providerPageSize),
                async queryFn({ pageParam, indicator, signal }) {
                    return traceHomeFeed(
                        'home.feed.provider',
                        {
                            route: 'activities',
                            source,
                            timeout_ms: HOME_PUBLIC_FEED_TIMEOUT_MS,
                        },
                        async (providerSpan) => {
                            const result = await withDeadline(
                                (deadlineSignal) =>
                                    getForYouActivities(source, requestPlatforms, pageParam, {
                                        indicator,
                                        language,
                                        signal: deadlineSignal,
                                        withSession: false,
                                    }),
                                HOME_PUBLIC_FEED_TIMEOUT_MS,
                                signal,
                            );
                            if (!result.done) throw new HomeFeedProviderTimeoutError();
                            successfulProviderCount += 1;
                            providerSpan.setAttribute('item_count', result.value.data.length);
                            return result.value;
                        },
                    );
                },
            })),
            {
                formatter: (data) => data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
                throwOnAllFailed: true,
            },
        );

        const page = await fetchOptions.queryFn({ pageParam: fetchOptions.initialPageParam });
        const status = successfulProviderCount === sources.length ? 'complete' : 'partial';
        cacheLife(status === 'complete' ? 'homeFeed' : 'homeFeedPartial');
        span.setAttribute('item_count', page.data.length);

        return {
            generatedAt: getHomeFeedTelemetryTimestamp(),
            seed: {
                data: {
                    pages: [{ ...page, data: page.data.map(compactActivityForPageTransfer) }],
                    pageParams: [fetchOptions.initialPageParam],
                },
                status,
            },
        };
    });
}

export async function getDiscoverActivitiesPageData(
    selectedPlatforms: ActivitiesPlatform[],
    activePlatforms: ActivitiesPlatform[],
    language: DiscoverArticleLanguage,
): Promise<HomeFeedSeed<DiscoverActivitiesInitialData>> {
    const startedAt = performance.now();
    try {
        const result = await getCachedDiscoverActivitiesPageData(selectedPlatforms, activePlatforms, language);
        const durationMs = performance.now() - startedAt;
        const cacheAgeMs = getHomeFeedCacheAge(result.generatedAt);
        await recordHomeFeedServeTrace({
            cache_age_ms: cacheAgeMs,
            duration_ms: durationMs,
            route: 'activities',
        });
        return result.seed;
    } catch (error) {
        const durationMs = performance.now() - startedAt;
        await recordHomeFeedServeTrace({ duration_ms: durationMs, route: 'activities' }, { error });
        throw error;
    }
}
