import { Source } from '@dimensiondev/enums';
import { createIndicator, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { cacheLife } from 'next/cache.js';

import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { compactPostsForPageTransfer } from '#/helpers/compactPostForPageTransfer.js';
import {
    getHomeFeedCacheAge,
    getHomeFeedTelemetryTimestamp,
    HomeFeedProviderTimeoutError,
    recordHomeFeedServeTrace,
    traceHomeFeed,
} from '#/helpers/homeFeedTracing.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { getLensWorldCupPosts } from '#/providers/lens/getLensWorldCupPosts.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

export type WorldCupFeedInitialData = InfiniteData<Pageable<Post, PageIndicator>, string>;

interface CachedWorldCupFeedPageData {
    generatedAt: number;
    seed: HomeFeedSeed<WorldCupFeedInitialData>;
}

const HOME_WORLD_CUP_PAGE_SIZE = 10;

async function getCachedWorldCupFeedPageData(): Promise<CachedWorldCupFeedPageData> {
    'use cache';

    return traceHomeFeed('home.feed.cache_fill', { route: 'world-cup-feed' }, async (span) => {
        const indicator = createIndicator(undefined, '', HOME_WORLD_CUP_PAGE_SIZE);
        const page = await traceHomeFeed(
            'home.feed.provider',
            {
                route: 'world-cup-feed',
                source: Source.Lens,
                timeout_ms: HOME_PUBLIC_FEED_TIMEOUT_MS,
            },
            async (providerSpan) => {
                const result = await withDeadline(
                    () => getLensWorldCupPosts(indicator, { withSession: false }),
                    HOME_PUBLIC_FEED_TIMEOUT_MS,
                );
                if (!result.done) throw new HomeFeedProviderTimeoutError();
                providerSpan.setAttribute('item_count', result.value.data.length);
                return result.value;
            },
        );

        cacheLife('homeFeed');
        span.setAttribute('item_count', page.data.length);
        return {
            generatedAt: getHomeFeedTelemetryTimestamp(),
            seed: {
                data: {
                    pages: [{ ...page, data: compactPostsForPageTransfer(page.data) }],
                    pageParams: [''],
                },
                status: 'complete',
            },
        };
    });
}

export async function getWorldCupFeedPageData(): Promise<HomeFeedSeed<WorldCupFeedInitialData>> {
    const startedAt = performance.now();
    try {
        const result = await getCachedWorldCupFeedPageData();
        const durationMs = performance.now() - startedAt;
        const cacheAgeMs = getHomeFeedCacheAge(result.generatedAt);
        await recordHomeFeedServeTrace({
            cache_age_ms: cacheAgeMs,
            duration_ms: durationMs,
            route: 'world-cup-feed',
        });
        return result.seed;
    } catch (error) {
        const durationMs = performance.now() - startedAt;
        await recordHomeFeedServeTrace({ duration_ms: durationMs, route: 'world-cup-feed' }, { error });
        throw error;
    }
}
