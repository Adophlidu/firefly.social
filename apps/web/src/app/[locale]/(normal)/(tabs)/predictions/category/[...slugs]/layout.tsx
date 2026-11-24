import type { LayoutProps } from '@dimensiondev/types';
import { msg } from '@lingui/core/macro';
import { notFound } from 'next/navigation.js';

import { getCachedPredictionSlugList } from '#/app/[locale]/(normal)/(tabs)/predictions/category/[...slugs]/getPredictionCategoryPageData.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';
import { isKnownPredictionCategory } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import { splitPredictionCategoryTab } from '#/helpers/prediction/category/splitPredictionCategoryTab.js';

interface Props extends LayoutProps<{ slugs: string[]; locale: string }> {}

export async function generateMetadata() {
    return createSiteMetadata('/predictions/category', {
        title: await createPageTitleSSR(msg`Predictions`),
    });
}

export default async function PredictionCategoryLayout({ children, params }: Props) {
    const { slugs } = splitPredictionCategoryTab((await params).slugs);
    const slugList = await getCachedPredictionSlugList();

    // An empty list means the slug-list fetch failed; don't 404 real categories then.
    if (slugList.length && !isKnownPredictionCategory(slugList, slugs)) notFound();

    return children;
}
