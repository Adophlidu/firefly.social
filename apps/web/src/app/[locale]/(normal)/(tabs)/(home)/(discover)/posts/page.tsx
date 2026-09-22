import { Source } from '@dimensiondev/enums';
import type { SearchProps } from '@dimensiondev/types';
import { unstable_rethrow } from 'next/navigation.js';
import { Suspense } from 'react';

import { getDiscoverPostsPageData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/posts/getDiscoverPostsPageData.js';
import { HomeFeedLoadError } from '#/components/HomeFeedLoadError.js';
import { DiscoverPostList, DiscoverPostListFallback } from '#/components/Posts/DiscoverPostList.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { parseHomePostSources } from '#/helpers/homeFeedParams.js';

export const metadata = createSiteMetadata('/posts');
// The data-bearing fallback is part of the initial HTML, so this route
// deliberately blocks until its URL-specific cached Seed is ready.
export const instant = false;
export const prefetch = 'partial';

type Props = SearchProps<{ source?: string | string[] }>;

export default async function Posts({ searchParams }: Props) {
    const { values } = parseHomePostSources((await searchParams).source);
    let initialFeedSeed;
    try {
        initialFeedSeed = await getDiscoverPostsPageData(values);
    } catch (error) {
        unstable_rethrow(error);
        return <HomeFeedLoadError />;
    }

    return (
        <Suspense
            fallback={
                <DiscoverPostListFallback source={Source.Posts} initialFeedSeed={initialFeedSeed} sources={values} />
            }
        >
            <DiscoverPostList source={Source.Posts} initialFeedSeed={initialFeedSeed} sources={values} />
        </Suspense>
    );
}
