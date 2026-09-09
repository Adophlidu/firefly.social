import { type Locale, PredictionPlatform } from '@dimensiondev/enums';
import { createIndicator, createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import type { InfiniteData } from '@tanstack/react-query';
import { cacheLife } from 'next/cache.js';

import { HOME_PUBLIC_FEED_TIMEOUT_MS, HomeFeedProviderTimeoutError } from '#/constants/homeFeed.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { getDiscoverPredictionList } from '#/providers/firefly/prediction/getDiscoverPredictionList.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

export type DiscoverPredictionInitialData = InfiniteData<Pageable<BetsActivity, PageIndicator>, string>;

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

async function getCachedDiscoverPredictionPageData(
    locale: Locale,
): Promise<HomeFeedSeed<DiscoverPredictionInitialData>> {
    'use cache';

    const indicator = createIndicator(undefined, '', HOME_PREDICTION_PAGE_SIZE);
    try {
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
        const page = result.value;

        cacheLife('homeFeed');
        return {
            data: {
                pages: [{ ...page, data: page.data.map(stripPredictionViewerState) }],
                pageParams: [''],
            },
            status: 'complete' as const,
        };
    } catch (error) {
        // A thrown timeout fails Next's static export (Vercel prerenders
        // every locale). Keep the empty seed short-lived so the client can refetch.
        if (!(error instanceof HomeFeedProviderTimeoutError)) throw error;
        cacheLife('homeFeedPartial');
        return {
            data: {
                pages: [createPageable([], indicator)],
                pageParams: [''],
            },
            status: 'partial' as const,
        };
    }
}

export async function getDiscoverPredictionPageData(
    locale: Locale,
): Promise<HomeFeedSeed<DiscoverPredictionInitialData>> {
    return getCachedDiscoverPredictionPageData(locale);
}
