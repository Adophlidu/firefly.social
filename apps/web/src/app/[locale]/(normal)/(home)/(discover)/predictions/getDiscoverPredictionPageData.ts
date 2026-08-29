import { type Locale, PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { cacheLife } from 'next/cache.js';

import { HOME_PUBLIC_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import {
    getHomeFeedCacheAge,
    getHomeFeedTelemetryTimestamp,
    HomeFeedProviderTimeoutError,
    recordHomeFeedServeTrace,
    traceHomeFeed,
} from '#/helpers/homeFeedTracing.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { getDiscoverPredictionList } from '#/providers/firefly/prediction/getDiscoverPredictionList.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

export type DiscoverPredictionInitialData = InfiniteData<Pageable<BetsActivity, PageIndicator>, string>;

interface CachedDiscoverPredictionPageData {
    generatedAt: number;
    seed: HomeFeedSeed<DiscoverPredictionInitialData>;
}

const HOME_PREDICTION_PAGE_SIZE = 10;

function stripPredictionViewerState(activity: BetsActivity): BetsActivity {
    return {
        ...activity,
        followingSources: [],
        has_bookmarked: false,
        hasBookmarked: false,
        is_like: false,
        isLiked: false,
    };
}

async function getCachedDiscoverPredictionPageData(locale: Locale): Promise<CachedDiscoverPredictionPageData> {
    'use cache';

    return traceHomeFeed('home.feed.cache_fill', { route: 'prediction' }, async (span) => {
        const indicator = createIndicator(undefined, '', HOME_PREDICTION_PAGE_SIZE);
        try {
            const page = await traceHomeFeed(
                'home.feed.provider',
                {
                    route: 'prediction',
                    source: PredictionPlatform.Polymarket,
                    timeout_ms: HOME_PUBLIC_FEED_TIMEOUT_MS,
                },
                async (providerSpan) => {
                    const result = await withDeadline(
                        (signal) =>
                            getDiscoverPredictionList({
                                indicator,
                                locale,
                                platforms: [PredictionPlatform.Polymarket],
                                signal,
                                withSession: false,
                            }),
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
                        pages: [{ ...page, data: page.data.map(stripPredictionViewerState) }],
                        pageParams: [''],
                    },
                    status: 'complete' as const,
                },
            };
        } catch (error) {
            // A thrown timeout fails Next's static export (Vercel prerenders
            // every locale). Keep the empty seed short-lived so the client can refetch.
            if (!(error instanceof HomeFeedProviderTimeoutError)) throw error;
            cacheLife('homeFeedPartial');
            span.setAttribute('item_count', 0);
            return {
                generatedAt: getHomeFeedTelemetryTimestamp(),
                seed: {
                    data: {
                        pages: [createPageable([], indicator)],
                        pageParams: [''],
                    },
                    status: 'partial' as const,
                },
            };
        }
    });
}

export async function getDiscoverPredictionPageData(
    locale: Locale,
): Promise<HomeFeedSeed<DiscoverPredictionInitialData>> {
    const startedAt = performance.now();
    try {
        const result = await getCachedDiscoverPredictionPageData(locale);
        const durationMs = performance.now() - startedAt;
        const cacheAgeMs = getHomeFeedCacheAge(result.generatedAt);
        await recordHomeFeedServeTrace({
            cache_age_ms: cacheAgeMs,
            duration_ms: durationMs,
            route: 'prediction',
        });
        return result.seed;
    } catch (error) {
        const durationMs = performance.now() - startedAt;
        await recordHomeFeedServeTrace({ duration_ms: durationMs, route: 'prediction' }, { error });
        throw error;
    }
}
