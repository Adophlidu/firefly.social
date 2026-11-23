import type { LayoutProps } from '@dimensiondev/types';

import { getCachedPredictionCategoryPageData } from '#/app/[locale]/(normal)/(tabs)/predictions/category/[...slugs]/getPredictionCategoryPageData.js';
import { PredictionCategoryPage } from '#/components/Prediction/Category/PredictionCategoryPage.js';
import { splitPredictionCategoryTab } from '#/helpers/prediction/category/splitPredictionCategoryTab.js';

interface Props extends LayoutProps<{ slugs: string[]; locale: string }> {}

// Prerender the categories the sidebar and Explore link to, like explore/[explore]/[source].
// Without static params this page is a dynamic segment: the client router never reuses it
// (dynamic stale time is zero), so every menu navigation refetches it and shows loading.tsx.
// As a static segment it is prefetched and served from the client cache for its cacheLife
// `stale` period; the props list refetches on mount anyway (initialDataUpdatedAt: 0).
// Other categories keep rendering on demand.
const STATIC_PRIMARY_SLUGS = ['trending', 'new'] as const;

export function generateStaticParams() {
    return STATIC_PRIMARY_SLUGS.map((slug) => ({ slugs: [slug] }));
}

export default async function Page({ params }: Props) {
    const { slugs: segments, locale } = await params;
    // The trailing tab segment (`/props`) is client state; the data only depends on the category.
    const { slugs } = splitPredictionCategoryTab(segments);
    const { slugList, initialPropsListPage } = await getCachedPredictionCategoryPageData(slugs, locale);

    return <PredictionCategoryPage slugs={slugs} slugList={slugList} initialPropsListPage={initialPropsListPage} />;
}
