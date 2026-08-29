import type { LayoutProps } from '@dimensiondev/types';
import { cacheLife } from 'next/cache.js';

import { getPredictionCategoryPageData } from '#/app/[locale]/(normal)/predictions/category/[...slugs]/getPredictionCategoryPageData.js';
import { PredictionCategoryPage } from '#/components/Prediction/Category/PredictionCategoryPage.js';

interface Props extends LayoutProps<{ slugs: string[]; locale: string }> {}

async function getCachedPredictionCategoryPageData(slugs: string[], locale: string) {
    'use cache';
    cacheLife({ revalidate: 60 });
    return getPredictionCategoryPageData(slugs, locale);
}

export default async function Page({ params }: Props) {
    const { slugs, locale } = await params;
    const { slugList, initialPropsListPage } = await getCachedPredictionCategoryPageData(slugs, locale);

    return <PredictionCategoryPage slugs={slugs} slugList={slugList} initialPropsListPage={initialPropsListPage} />;
}
