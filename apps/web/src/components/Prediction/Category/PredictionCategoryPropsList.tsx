'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { useRefetchWhenReady } from '@dimensiondev/hooks/useRefetchWhenReady';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useSuspenseInfiniteQuery } from '@tanstack/react-query';
import { uniqBy } from 'lodash-es';
import { memo, useCallback } from 'react';

import { BetItem } from '#/components/BetItem.js';
import { ListInPage } from '#/components/ListInPage.js';
import { PredictionPolymarketListItem } from '#/components/Prediction/PredictionPolymarketListItem.js';
import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import type { PredictionCategoryPropsInitialData } from '#/helpers/buildPredictionCategoryPropsInitialData.js';
import { formatPolymarketEventListData } from '#/helpers/formatPolymarketEventListData.js';
import { collapsePeriodicCryptoEvents } from '#/helpers/prediction/category/collapsePeriodicCryptoEvents.js';
import { FIFA_EXCLUDE_TAG_ID } from '#/helpers/prediction/category/isFifaCategoryContext.js';
import {
    getCategoryPropsTagSlug,
    getPropsListSlugParams,
} from '#/helpers/prediction/category/parseCategoryRouteParams.js';
import type { CategorySlugContext } from '#/helpers/prediction/category/resolveCategorySlugContext.js';
import { shouldShowGamesPropsTabs } from '#/helpers/prediction/category/shouldShowGamesTab.js';
import { usePolymarketListSportsPrices } from '#/hooks/prediction/usePolymarketListSportsPrices.js';
import { useAsyncStatusAll } from '#/hooks/useAsyncStatus.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useLocale } from '#/hooks/useLocale.js';
import { getEventList } from '#/providers/firefly/prediction/getEventList.js';
import {
    GAMMA_EVENTS_PAGE_SIZE,
    getGammaEventsWithBookmarkStatus,
} from '#/providers/firefly/prediction/getGammaEvents.js';
import type { PolymarketEventListData } from '#/providers/types/Firefly.js';

interface Props {
    context: CategorySlugContext;
    initialPropsListPage?: PredictionCategoryPropsInitialData;
}

function getBetsItemContent(_: number, data: PolymarketEventListData) {
    return (
        <div className="pb-3">
            <BetItem
                key={data.id}
                event={formatPolymarketEventListData(data)}
                openLinkInNewTab={false}
                platform={PredictionPlatform.Polymarket}
            />
        </div>
    );
}

const SportsCategoryPropsListContent = memo<{ tagSlug: string }>(function SportsCategoryPropsListContent({ tagSlug }) {
    const locale = useLocale();
    const fireflyAccountId = useFireflyAccountId();
    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['prediction', 'category', 'gamma-events', tagSlug, locale, fireflyAccountId],
        queryFn: ({ pageParam }) =>
            getGammaEventsWithBookmarkStatus({
                tag_slug: tagSlug,
                offset: pageParam,
                exclude_tag_id: FIFA_EXCLUDE_TAG_ID,
                locale,
            }),
        initialPageParam: 0,
        getNextPageParam: (lastPage, _allPages, lastPageParam) => {
            if (lastPage.length < GAMMA_EVENTS_PAGE_SIZE) return undefined;
            return lastPageParam + GAMMA_EVENTS_PAGE_SIZE;
        },
        select: (data) =>
            uniqBy(
                data.pages.flatMap((page) => page),
                'id',
            ),
    });

    return (
        <div className="px-4 pb-8 pt-0">
            <ListInPage
                queryResult={queryResult}
                source={Source.Prediction}
                VirtualListProps={{
                    listKey: `${ScrollListKey.Prediction}:category:gamma:${tagSlug}`,
                    computeItemKey: (_, item) => item.id,
                    itemContent: getBetsItemContent,
                }}
                NoResultsFallbackProps={{
                    message: <Trans>No predictions found</Trans>,
                }}
            />
        </div>
    );
});

const SportsCategoryPropsList = memo<{ context: CategorySlugContext }>(function SportsCategoryPropsList({ context }) {
    const tagSlug = getCategoryPropsTagSlug(context);

    if (!tagSlug) {
        return (
            <p className="px-4 py-12 text-center text-sm text-second">
                <Trans>No predictions found</Trans>
            </p>
        );
    }

    return <SportsCategoryPropsListContent tagSlug={tagSlug} />;
});

const CategoryEventListPropsList = memo<{
    context: CategorySlugContext;
    initialPropsListPage?: PredictionCategoryPropsInitialData;
}>(function CategoryEventListPropsList({ context, initialPropsListPage }) {
    const locale = useLocale();
    const fireflyAccountId = useFireflyAccountId();
    const { slug, subSlug } = getPropsListSlugParams(context);
    const isSyncing = useAsyncStatusAll();

    const queryResult = useSuspenseInfiniteQuery({
        queryKey: ['prediction', 'category', 'props-list', slug, subSlug, locale, fireflyAccountId],
        queryFn: async ({ pageParam }) => {
            const indicator = createIndicator(undefined, pageParam);
            return getEventList({ slug, subSlug, indicator, locale });
        },
        initialPageParam: '',
        getNextPageParam: (lastPage) => {
            if (lastPage?.data.length === 0) return undefined;
            return lastPage?.nextIndicator?.id;
        },
        select: (data) =>
            // FW-8060: collapse periodic Up/Down windows (one card per coin × period) so trending/new
            // don't show N identically-titled `BTC Up or Down 15m` cards.
            collapsePeriodicCryptoEvents(
                uniqBy(
                    data.pages.flatMap((page) => page?.data || []),
                    'id',
                ),
            ),
        initialData: fireflyAccountId ? undefined : initialPropsListPage,
        initialDataUpdatedAt: !fireflyAccountId && initialPropsListPage ? 0 : undefined,
    });

    useRefetchWhenReady(!fireflyAccountId && !!initialPropsListPage && !isSyncing, queryResult.refetch);

    const items = queryResult.data;
    const liveMarketPrices = usePolymarketListSportsPrices(items);

    const itemContent = useCallback(
        (_: number, data: PolymarketEventListData) => (
            <div className="pb-3">
                <PredictionPolymarketListItem data={data} liveMarketPrices={liveMarketPrices} />
            </div>
        ),
        [liveMarketPrices],
    );

    return (
        <div className="px-4 pb-8 pt-0">
            <ListInPage
                queryResult={queryResult}
                source={Source.Prediction}
                VirtualListProps={{
                    listKey: `${ScrollListKey.Prediction}:category:${slug}:${subSlug ?? ''}`,
                    initialItemCount: Math.min(items.length, SSR_LIST_LIMIT),
                    computeItemKey: (_, item) => item.id,
                    itemContent,
                }}
                NoResultsFallbackProps={{
                    message: <Trans>No predictions found</Trans>,
                }}
            />
        </div>
    );
});

export const PredictionCategoryPropsList = memo<Props>(function PredictionCategoryPropsList({
    context,
    initialPropsListPage,
}) {
    if (shouldShowGamesPropsTabs(context)) {
        return <SportsCategoryPropsList context={context} />;
    }

    return <CategoryEventListPropsList context={context} initialPropsListPage={initialPropsListPage} />;
});
