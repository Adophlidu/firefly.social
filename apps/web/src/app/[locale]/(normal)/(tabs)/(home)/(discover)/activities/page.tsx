import { Locale } from '@dimensiondev/enums';
import { unstable_rethrow } from 'next/navigation.js';
import { Suspense } from 'react';

import { getDiscoverActivitiesPageData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/activities/getDiscoverActivitiesPageData.js';
import { ForYouActivities, ForYouActivitiesFallback } from '#/components/Activities/ForYouActivities.js';
import { HomeFeedLoadError } from '#/components/HomeFeedLoadError.js';
import { HomeTimelineScrollMemory } from '#/components/HomeTab/HomeTimelineScroll.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { getHomeActivityPlatforms, parseHomeActivityPlatforms } from '#/helpers/homeFeedParams.js';
import { resolveLocale } from '#/helpers/resolveLocale.js';

export const metadata = createSiteMetadata('/activities');
// The data-bearing fallback is part of the initial HTML, so this route
// deliberately blocks until its URL-specific cached Seed is ready.
export const instant = false;
export const prefetch = 'partial';

interface Props {
    params: Promise<{ locale: string }>;
    searchParams: Promise<{ platform?: string | string[] }>;
}

export default async function Page({ params, searchParams }: Props) {
    const [{ locale: localeParam }, { platform }] = await Promise.all([params, searchParams]);
    const locale = resolveLocale(localeParam);
    const language = locale === Locale.zhHans || locale === Locale.zhHant ? 'cn' : 'en';
    const availablePlatforms = getHomeActivityPlatforms(language === 'cn');
    const { selectedValues, values } = parseHomeActivityPlatforms(platform, availablePlatforms);
    let initialFeedSeed;
    try {
        initialFeedSeed = await getDiscoverActivitiesPageData(selectedValues, values, language);
    } catch (error) {
        unstable_rethrow(error);
        return <HomeFeedLoadError />;
    }

    return (
        <>
            <HomeTimelineScrollMemory />
            <Suspense fallback={<ForYouActivitiesFallback initialFeedSeed={initialFeedSeed} />}>
                <ForYouActivities
                    activePlatforms={values}
                    initialFeedSeed={initialFeedSeed}
                    language={language}
                    selectedPlatforms={selectedValues}
                />
            </Suspense>
        </>
    );
}
