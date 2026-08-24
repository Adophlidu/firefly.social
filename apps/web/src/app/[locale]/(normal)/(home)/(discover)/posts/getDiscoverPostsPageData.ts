import { SOCIAL_DISCOVER_SOURCE } from '@dimensiondev/constants/computed';
import { Source } from '@dimensiondev/enums';
import { getMultiInfiniteQueryPageableFetchOptions } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';
import { cache } from 'react';

import { buildDiscoverFeedInitialData, type DiscoverFeedInitialData } from '#/helpers/buildDiscoverFeedInitialData.js';
import { resolveSocialMediaProvider } from '#/helpers/resolveSocialMediaProvider.js';

async function getCachedDiscoverPostsPageData(): Promise<DiscoverFeedInitialData | undefined> {
    'use cache';
    cacheLife({ revalidate: 60 });

    const fetchOptions = getMultiInfiniteQueryPageableFetchOptions(
        ['posts', Source.Posts, 'discover'],
        SOCIAL_DISCOVER_SOURCE.map((source) => ({
            key: source,
            // Bluesky's discover feed is often slower than Lens/Farcaster; cap SSR so it cannot stall the page.
            timeout: source === Source.Bsky ? 3 * 1000 : undefined,
            queryFn: ({ pageParam, signal }) => {
                const indicator = pageParam ? createIndicator(undefined, pageParam) : undefined;
                return resolveSocialMediaProvider(source).discoverPosts(indicator, signal);
            },
        })),
    );

    const page = await runInSafeAsync(() => fetchOptions.queryFn({ pageParam: fetchOptions.initialPageParam }));
    if (!page?.data.length) return undefined;
    return buildDiscoverFeedInitialData(page, fetchOptions.initialPageParam);
}

export const getDiscoverPostsPageData = cache(getCachedDiscoverPostsPageData);
