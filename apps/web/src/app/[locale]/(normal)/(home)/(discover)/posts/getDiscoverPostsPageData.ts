import { type SocialDiscoverSource, Source } from '@dimensiondev/enums';
import { getMultiInfiniteQueryPageableFetchOptions } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { createIndicator, INITIAL_PAGEABLE_PARAM } from '@dimensiondev/utils/pageable';
import { cacheLife } from 'next/cache.js';

import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { buildDiscoverFeedInitialData, type DiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import {
    getHomeFeedCacheAge,
    getHomeFeedTelemetryTimestamp,
    HomeFeedProviderTimeoutError,
    recordHomeFeedServeTrace,
    traceHomeFeed,
} from '#/helpers/homeFeedTracing.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

interface CachedDiscoverPostsPageData {
    generatedAt: number;
    seed: HomeFeedSeed<DiscoverFeedInitialData | undefined>;
}

const HOME_POSTS_PROVIDER_PAGE_SIZE = 10;

async function getCachedDiscoverPostsPageData(sources: SocialDiscoverSource[]): Promise<CachedDiscoverPostsPageData> {
    'use cache';

    return traceHomeFeed('home.feed.cache_fill', { route: 'posts' }, async (span) => {
        let successfulProviderCount = 0;
        const fetchOptions = getMultiInfiniteQueryPageableFetchOptions(
            ['posts', Source.Posts, 'discover'],
            sources.map((source) => ({
                key: source,
                initialPageParam: createIndicator(undefined, INITIAL_PAGEABLE_PARAM, HOME_POSTS_PROVIDER_PAGE_SIZE),
                async queryFn({ pageParam, indicator, signal }) {
                    return traceHomeFeed(
                        'home.feed.provider',
                        {
                            route: 'posts',
                            source,
                            timeout_ms: HOME_PUBLIC_FEED_TIMEOUT_MS,
                        },
                        async (providerSpan) => {
                            const result = await withDeadline(
                                (deadlineSignal) =>
                                    resolveSocialMediaProvider(source).discoverPosts(
                                        indicator ?? (pageParam ? createIndicator(undefined, pageParam) : undefined),
                                        deadlineSignal,
                                        { withSession: false },
                                    ),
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
            { throwOnAllFailed: true },
        );

        const page = await fetchOptions.queryFn({ pageParam: fetchOptions.initialPageParam });
        const status = successfulProviderCount === sources.length ? 'complete' : 'partial';
        cacheLife(status === 'complete' ? 'homeFeed' : 'homeFeedPartial');
        // An empty successful page is still a valid seed. Omitting initialData
        // would make the client query run the anonymous providers again during
        // SSR/hydration and discard the server's cursor/status decision.
        const data = buildDiscoverFeedInitialData(page, fetchOptions.initialPageParam);
        span.setAttribute('item_count', page.data.length);
        return { generatedAt: getHomeFeedTelemetryTimestamp(), seed: { data, status } };
    });
}

export async function getDiscoverPostsPageData(
    sources: SocialDiscoverSource[],
): Promise<HomeFeedSeed<DiscoverFeedInitialData | undefined>> {
    const startedAt = performance.now();
    try {
        const result = await getCachedDiscoverPostsPageData(sources);
        const durationMs = performance.now() - startedAt;
        const cacheAgeMs = getHomeFeedCacheAge(result.generatedAt);
        await recordHomeFeedServeTrace({
            cache_age_ms: cacheAgeMs,
            duration_ms: durationMs,
            route: 'posts',
        });
        return result.seed;
    } catch (error) {
        const durationMs = performance.now() - startedAt;
        await recordHomeFeedServeTrace({ duration_ms: durationMs, route: 'posts' }, { error });
        throw error;
    }
}
