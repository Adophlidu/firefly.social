'use client';

import { PredictionPlatform, ScrollListKey, Source } from '@dimensiondev/enums';
import { Loading } from '@dimensiondev/ui/Loading';
import { createIndicator } from '@dimensiondev/utils/pageable';
import { Trans } from '@lingui/react/macro';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import type { DiscoverPredictionInitialData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/predictions/getDiscoverPredictionPageData.js';
import { ListInPage } from '#/components/ListInPage.js';
import { PredictionActivityItem } from '#/components/Prediction/PredictionActivityItem.js';
import { StaticListInPage } from '#/components/StaticListInPage.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import { fetchFeedPageWithCursorRecovery, selectPagesAfterRestart } from '#/helpers/feedCursorRecovery.js';
import { resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useFeedCursorRecovery } from '#/hooks/useFeedCursorRecovery.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useHomeFeedInitialData } from '#/hooks/useHomeFeedInitialData.js';
import { useLocale } from '#/hooks/useLocale.js';
import { usePersonalizedFeedReconciliation } from '#/hooks/usePersonalizedFeedReconciliation.js';
import { getDiscoverBetsFeed } from '#/providers/firefly/feed/getDiscoverBetsFeed.js';
import type { BetsActivity } from '#/providers/types/Firefly.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

const PLATFORMS: PredictionPlatform[] = [PredictionPlatform.Polymarket];

function getPredictionActivityItem(index: number, activity: BetsActivity, onClick?: () => void) {
    return <PredictionActivityItem activity={activity} key={`${activity.slug}-${index}`} onLinkClick={onClick} />;
}

export function DiscoverPredictionTimelineFallback({
    initialFeedSeed,
}: {
    initialFeedSeed?: HomeFeedSeed<DiscoverPredictionInitialData>;
}) {
    const activities = initialFeedSeed?.data.pages.flatMap((page) => page.data).slice(0, SSR_LIST_LIMIT) ?? [];

    // Timeout seeds are empty by design so the client can refill — show a spinner, not "no data".
    if (!activities.length && initialFeedSeed?.status === 'partial') {
        return <Loading />;
    }

    return (
        <StaticListInPage
            source={Source.Prediction}
            data={activities}
            VirtualListProps={{
                useWindowScroll: true,
                listKey: `${ScrollListKey.Prediction}:discover`,
                initialItemCount: activities.length,
                computeItemKey: (index, activity) => `${activity.slug}-${index}`,
                itemContent: (index, activity) => getPredictionActivityItem(index, activity),
            }}
        />
    );
}

export function DiscoverPredictionTimeline({
    initialFeedSeed,
}: {
    initialFeedSeed?: HomeFeedSeed<DiscoverPredictionInitialData>;
}) {
    const locale = useLocale();
    const fireflyAccountId = useFireflyAccountId();
    const accountScope = fireflyAccountId ? resolveFollowingQueryScope(fireflyAccountId) : undefined;
    const queryScope = accountScope ?? 'anonymous';
    const anonymousQueryKey = useMemo(() => ['bets', 'list', 'discover', 'anonymous', locale], [locale]);
    const queryKey = useMemo(() => ['bets', 'list', 'discover', queryScope, locale], [locale, queryScope]);
    const refreshQueryKey = useMemo(
        () => ['bets', 'list', 'discover-viewer', accountScope, locale],
        [accountScope, locale],
    );
    const initialData = useHomeFeedInitialData({
        anonymousQueryKey,
        initialData: initialFeedSeed?.data,
        isAnonymous: !accountScope,
    });
    const fetchPersonalizedFirstPage = useCallback(
        async (signal: AbortSignal) => {
            const result = await withDeadline(
                (deadlineSignal) =>
                    getDiscoverBetsFeed({
                        indicator: createIndicator(undefined, '', SSR_LIST_LIMIT),
                        platforms: PLATFORMS,
                        locale,
                        signal: deadlineSignal,
                        withSession: true,
                    }),
                HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                signal,
            );
            if (!result.done) throw new Error('The prediction feed request timed out.');
            return result.value;
        },
        [locale],
    );
    const viewerRefresh = usePersonalizedFeedReconciliation({
        enabled: !!accountScope,
        feedQueryKey: queryKey,
        fetchFirstPage: fetchPersonalizedFirstPage,
        reconciliationKey: `${accountScope ?? 'anonymous'}|${locale}`,
        refreshQueryKey,
    });

    const queryResult = useInfiniteQuery({
        queryKey,
        queryFn: ({ pageParam, signal }) =>
            // Each attempt gets its own deadline: the recovery request is a fresh first-page load.
            fetchFeedPageWithCursorRecovery(pageParam, async (cursor) => {
                const indicator = createIndicator(undefined, cursor, SSR_LIST_LIMIT);
                const result = await withDeadline(
                    (deadlineSignal) =>
                        getDiscoverBetsFeed({
                            indicator,
                            platforms: PLATFORMS,
                            locale,
                            signal: deadlineSignal,
                            withSession: viewerRefresh.isPersonalized,
                        }),
                    HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                    signal,
                );
                if (!result.done) throw new Error('The prediction feed request timed out.');
                return result.value;
            }),
        initialPageParam: '',
        getNextPageParam: (lastPage) => lastPage.nextIndicator?.id,
        select: (data) => selectPagesAfterRestart(data.pages).flatMap((x) => x.data),
        ...initialData,
        meta:
            initialFeedSeed || fireflyAccountId
                ? { rscSeededByProp: !!initialFeedSeed, viewerScoped: !!fireflyAccountId }
                : undefined,
        // Partial empty seeds must refetch immediately; a non-zero staleTime left the
        // empty message on screen for the full freshness window.
        staleTime: fireflyAccountId ? Infinity : initialFeedSeed?.status === 'partial' ? 0 : 60_000,
    });
    useFeedCursorRecovery(queryKey, queryResult.dataUpdatedAt);
    const activities = queryResult.data ?? [];
    const awaitingPartialRefetch =
        initialFeedSeed?.status === 'partial' && activities.length === 0 && !queryResult.isFetchedAfterMount;
    const awaitingViewerRefresh = viewerRefresh.isRefreshing && activities.length === 0;
    // A failed or timed-out feed reads as an empty list.
    const visibleQueryResult = {
        ...queryResult,
        data: activities,
        hasNextPage: viewerRefresh.isRefreshing ? false : queryResult.hasNextPage,
        isError: false,
        isFetching: queryResult.isFetching || awaitingPartialRefetch || awaitingViewerRefresh,
    };

    return (
        <ListInPage
            source={Source.Prediction}
            key={Source.Prediction}
            queryResult={visibleQueryResult}
            NoResultsFallbackProps={{ message: <Trans>No predictions yet</Trans> }}
            VirtualListProps={{
                useWindowScroll: true,
                listKey: `${ScrollListKey.Prediction}:discover`,
                initialItemCount: Math.min(activities.length, SSR_LIST_LIMIT),
                computeItemKey: (index, activity) => `${activity.slug}-${index}`,
                itemContent: (index, activity) => getPredictionActivityItem(index, activity),
            }}
        />
    );
}
