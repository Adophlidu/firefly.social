import type { LayoutProps } from '@dimensiondev/types';

import { getCachedPredictionCategoryPageData } from '#/app/[locale]/(normal)/predictions/category/[...slugs]/getPredictionCategoryPageData.js';
import { PredictionCategoryPage } from '#/components/Prediction/Category/PredictionCategoryPage.js';

interface Props extends LayoutProps<{ slugs: string[]; locale: string }> {}

export default async function Page({ params }: Props) {
    const { slugs, locale } = await params;
    const { slugList, initialPropsListPage } = await getCachedPredictionCategoryPageData(slugs, locale);

    return <PredictionCategoryPage slugs={slugs} slugList={slugList} initialPropsListPage={initialPropsListPage} />;
}
