import { EXPLORE_SOURCES } from '@dimensiondev/constants/computed';
import { type ExploreSource, type ExploreSourceInURL, ExploreType, type TrendingType } from '@dimensiondev/enums';
import type { LayoutProps } from '@dimensiondev/types';
import { notFound } from 'next/navigation.js';

import { getExploreChannelsPageData } from '#/app/[locale]/(normal)/(explore)/explore/[explore]/[source]/getExploreChannelsPageData.js';
import { ExplorePage } from '#/app/[locale]/(normal)/(explore)/explore/pages/Explore.js';
import { ExploreChannelsProvider } from '#/components/Explores/ExploreChannelsContext.js';
import { resolveSourceFromUrl } from '#/helpers/resolveSource.js';

interface Props extends LayoutProps<{ source: string; explore: ExploreType }> {}

const STATIC_PREDICTION_SOURCES = ['trending', 'new'] as const;

export function generateStaticParams() {
    return STATIC_PREDICTION_SOURCES.map((source) => ({ explore: ExploreType.Prediction, source }));
}

export default async function Page(props: Props) {
    const { source, explore } = await props.params;

    if (explore === ExploreType.Prediction) {
        return <ExplorePage source={source} type={explore} />;
    }

    const validSources = EXPLORE_SOURCES[explore];
    const exploreSource =
        explore === ExploreType.CryptoTrends
            ? (source as TrendingType)
            : (resolveSourceFromUrl(source as ExploreSourceInURL) as ExploreSource);
    if (validSources?.length && !validSources.includes(exploreSource)) {
        notFound();
    }

    const page = <ExplorePage source={exploreSource} type={explore} />;
    if (explore !== ExploreType.TopChannels) return page;

    const initialChannelsPage = await getExploreChannelsPageData(source);
    return <ExploreChannelsProvider initialChannelsPage={initialChannelsPage}>{page}</ExploreChannelsProvider>;
}
