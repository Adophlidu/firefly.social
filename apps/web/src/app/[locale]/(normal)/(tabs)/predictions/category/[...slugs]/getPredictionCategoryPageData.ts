import { createIndicator } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { cacheLife } from 'next/cache.js';
import { cache } from 'react';

import { FIFA_SLUG } from '#/constants/bets.js';
import {
    buildPredictionCategoryPropsInitialData,
    type PredictionCategoryPropsInitialData,
} from '#/helpers/buildPredictionCategoryPropsInitialData.js';
import { CRYPTO_PRIMARY_SLUG } from '#/helpers/prediction/category/constants.js';
import { enrichSlugListWithCryptoTree } from '#/helpers/prediction/category/enrichSlugListWithCryptoTree.js';
import { getDefaultSecondaryCategoryItem } from '#/helpers/prediction/category/getDefaultSecondaryCategoryItem.js';
import { getPropsListSlugParams } from '#/helpers/prediction/category/parseCategoryRouteParams.js';
import { resolveCategorySlugContext } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import { shouldShowGamesTab } from '#/helpers/prediction/category/shouldShowGamesTab.js';
import { resolveLocale } from '#/helpers/resolveLocale.js';
import { getEventList } from '#/providers/firefly/prediction/getEventList.js';
import { getEventSlugList } from '#/providers/firefly/prediction/getEventSlugList.js';
import type { PolymarketEventSlugListData } from '#/providers/types/Firefly.js';

export interface PredictionCategoryPageData {
    slugList: PolymarketEventSlugListData[];
    initialPropsListPage?: PredictionCategoryPropsInitialData;
}

// Primary categories whose event-list query is fully derivable from the URL: getEventList
// sends tag_slug only for non-trending/new slugs, and order branches on the slug alone, so for
// these the event list does NOT depend on the slug-list response. We can therefore fire the
// slug-list fetch and the event-list fetch concurrently on SSR (saves the slug-list latency).
const URL_DERIVABLE_PRIMARY_SLUGS = new Set(['trending', 'new']);

export async function getCachedPredictionSlugList() {
    'use cache';
    const slugListRaw = await runInSafeAsync(() => getEventSlugList());
    // Retry a failed fetch soon. `expire` stays at 5 minutes so this is not a short-lived cache,
    // which prerendering would turn into a dynamic hole.
    if (slugListRaw?.length) cacheLife({ revalidate: 60 });
    else cacheLife({ revalidate: 5, expire: 300 });
    // Graft the frontend-defined Crypto tab tree so crypto/quick-buy/1h etc. resolve on SSR.
    return enrichSlugListWithCryptoTree((slugListRaw ?? []).filter((item) => item.slug !== FIFA_SLUG));
}

const getPredictionCategoryPageData = cache(
    async (slugs: string[], locale: string): Promise<PredictionCategoryPageData> => {
        const resolvedLocale = resolveLocale(locale);
        const primarySlug = slugs[0];
        const canPrefetchInParallel = slugs.length === 1 && URL_DERIVABLE_PRIMARY_SLUGS.has(primarySlug);

        // Kick off the slug-list fetch always; start the event-list fetch concurrently for the
        // URL-derivable paths above. The prefetch is only consumed if the resolved category
        // actually matches; otherwise it is discarded (worst case one wasted fetch, never wrong).
        const slugListPromise = getCachedPredictionSlugList();
        const prefetchPromise = canPrefetchInParallel
            ? runInSafeAsync(() =>
                  getEventList({
                      slug: primarySlug,
                      indicator: createIndicator(undefined, ''),
                      locale: resolvedLocale,
                  }),
              )
            : null;

        const slugList = await slugListPromise;

        const context = resolveCategorySlugContext(slugList, slugs);
        if (!context) {
            return { slugList };
        }

        if (context.depth === 1 && getDefaultSecondaryCategoryItem(context.primaryItem)) {
            return { slugList };
        }

        // Crypto lists are client-fetched via the gamma/events endpoints (see
        // PredictionCategoryCryptoPropsList) — skip the generic SSR props prefetch for them.
        if (context.primaryItem.slug === CRYPTO_PRIMARY_SLUG) {
            return { slugList };
        }

        if (shouldShowGamesTab(context.activeItem)) {
            return { slugList };
        }

        const { slug, subSlug } = getPropsListSlugParams(context);
        // Consume the concurrent prefetch only when its params match the resolved category
        // (depth-1 trending/new). Otherwise fall back to the sequential fetch with the real
        // params — identical to the pre-parallelization behavior.
        const page =
            prefetchPromise && slug === primarySlug && !subSlug
                ? await prefetchPromise
                : await runInSafeAsync(() =>
                      getEventList({
                          slug,
                          subSlug,
                          indicator: createIndicator(undefined, ''),
                          locale: resolvedLocale,
                      }),
                  );

        return {
            slugList,
            initialPropsListPage: page ? buildPredictionCategoryPropsInitialData(page) : undefined,
        };
    },
);

export async function getCachedPredictionCategoryPageData(slugs: string[], locale: string) {
    'use cache';
    cacheLife({ revalidate: 60 });
    return getPredictionCategoryPageData(slugs, locale);
}
