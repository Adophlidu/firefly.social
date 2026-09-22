'use client';

import { ActivitiesPlatform, AsyncStatus, ScrollListKey, Source } from '@dimensiondev/enums';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { useMultiInfiniteQueryPageable } from '@dimensiondev/hooks/useMultiInfiniteQueryPageable';
import { createIndicator, INITIAL_PAGEABLE_PARAM } from '@dimensiondev/utils/pageable';
import { useCallback, useMemo } from 'react';

import type { DiscoverActivitiesInitialData } from '#/app/[locale]/(normal)/(tabs)/(home)/(discover)/activities/getDiscoverActivitiesPageData.js';
import { getForYouActivities } from '#/components/Activities/getActivities.js';
import { getActivitiesItemContent } from '#/components/Activities/getActivitiesItemContent.js';
import { ListInPage } from '#/components/ListInPage.js';
import { StaticListInPage } from '#/components/StaticListInPage.js';
import { HOME_PERSONALIZED_FEED_TIMEOUT_MS } from '#/constants/homeFeed.js';
import { SSR_LIST_LIMIT } from '#/constants/ssr.js';
import { resolveFollowingQueryScope } from '#/helpers/followingQueryKeys.js';
import { withDeadline } from '#/helpers/withDeadline.js';
import { useHomeFeedInitialData } from '#/hooks/useHomeFeedInitialData.js';
import { useRefreshDiscoverActivitySources } from '#/hooks/useRefreshDiscoverActivitySources.js';
import type { DiscoverArticleLanguage } from '#/providers/firefly/feed/getDiscoverArticlesFeed.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import type { HomeFeedSeed } from '#/types/HomeFeedSeed.js';

interface ForYouActivitiesProps {
    activePlatforms: ActivitiesPlatform[];
    initialFeedSeed?: HomeFeedSeed<DiscoverActivitiesInitialData>;
    language: DiscoverArticleLanguage;
    selectedPlatforms: ActivitiesPlatform[];
}

export function ForYouActivitiesFallback({ initialFeedSeed }: Pick<ForYouActivitiesProps, 'initialFeedSeed'>) {
    const activities = initialFeedSeed?.data.pages.flatMap((page) => page.data).slice(0, SSR_LIST_LIMIT) ?? [];
    const listKey = `${ScrollListKey.Activities}:for-you`;

    return (
        <StaticListInPage
            source={Source.Wallet}
            data={activities}
            VirtualListProps={{
                listKey,
                initialItemCount: activities.length,
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) => getActivitiesItemContent(index, item, listKey),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}

export function ForYouActivities({
    activePlatforms,
    initialFeedSeed,
    language,
    selectedPlatforms,
}: ForYouActivitiesProps) {
    const mounted = useMounted();
    const fireflyStatus = useFireflyProfileStore.use.status();
    const currentProfileSession = useFireflyProfileStore.use.currentProfileSession();
    const fireflyAccountId =
        mounted && fireflyStatus === AsyncStatus.Idle ? currentProfileSession?.profileId : undefined;
    const accountScope = fireflyAccountId ? resolveFollowingQueryScope(fireflyAccountId) : undefined;
    const queryScope = accountScope ?? 'anonymous';
    const sources = useMemo(() => {
        const result: Array<Source.Article | Source.DAOs> = [];
        if (activePlatforms.some((platform) => platform !== ActivitiesPlatform.Snapshot)) result.push(Source.Article);
        if (activePlatforms.includes(ActivitiesPlatform.Snapshot)) result.push(Source.DAOs);
        return result;
    }, [activePlatforms]);
    const providerPageSize = sources.length > 1 ? SSR_LIST_LIMIT / 2 : SSR_LIST_LIMIT;
    const requestPlatforms = selectedPlatforms.length ? activePlatforms : undefined;
    const anonymousQueryKey = useMemo(
        () => ['activities', 'discover', selectedPlatforms, activePlatforms, language, 'anonymous'],
        [activePlatforms, language, selectedPlatforms],
    );
    const queryKey = useMemo(
        () => ['activities', 'discover', selectedPlatforms, activePlatforms, language, queryScope],
        [activePlatforms, language, queryScope, selectedPlatforms],
    );
    const initialData = useHomeFeedInitialData({
        anonymousQueryKey,
        initialData: initialFeedSeed?.data,
        isAnonymous: !accountScope,
    });
    const fetchPersonalizedFirstPage = useCallback(
        async (source: Source.Article | Source.DAOs, signal: AbortSignal) => {
            const indicator = createIndicator(undefined, '', providerPageSize);
            const result = await withDeadline(
                (deadlineSignal) =>
                    getForYouActivities(source, requestPlatforms, undefined, {
                        indicator,
                        language,
                        signal: deadlineSignal,
                        withSession: true,
                    }),
                HOME_PERSONALIZED_FEED_TIMEOUT_MS,
                signal,
            );
            if (!result.done) throw new DOMException('The provider request timed out.', 'TimeoutError');
            return result.value;
        },
        [language, providerPageSize, requestPlatforms],
    );
    const viewerRefresh = useRefreshDiscoverActivitySources({
        feedQueryKey: queryKey,
        fetchFirstPage: fetchPersonalizedFirstPage,
        reconciliationKey: accountScope
            ? `${accountScope}|${activePlatforms.join('|')}|${selectedPlatforms.join('|')}|${language}`
            : undefined,
        sources,
    });

    const queryResult = useMultiInfiniteQueryPageable(
        queryKey,
        sources.map((source) => ({
            key: source,
            initialPageParam: createIndicator(undefined, INITIAL_PAGEABLE_PARAM, providerPageSize),
            timeout: HOME_PERSONALIZED_FEED_TIMEOUT_MS,
            async queryFn({ pageParam, indicator, signal }) {
                const result = await getForYouActivities(source, requestPlatforms, pageParam, {
                    indicator,
                    language,
                    signal,
                    withSession: viewerRefresh.refreshedSources.includes(source),
                });

                return result;
            },
        })),
        (data) => {
            return data.pages.flatMap((page) =>
                page.data.concat().sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0)),
            );
        },
        {
            ...initialData,
            meta:
                initialFeedSeed || fireflyAccountId
                    ? { rscSeededByProp: !!initialFeedSeed, viewerScoped: !!fireflyAccountId }
                    : undefined,
            staleTime: fireflyAccountId ? Infinity : initialFeedSeed?.status === 'partial' ? 10_000 : 60_000,
            throwOnAllFailed: true,
        },
    );
    const visibleQueryResult = viewerRefresh.isRefreshing ? { ...queryResult, hasNextPage: false } : queryResult;

    return (
        <ListInPage
            source={Source.Wallet}
            queryResult={visibleQueryResult}
            VirtualListProps={{
                listKey: `${ScrollListKey.Activities}:for-you`,
                initialItemCount: Math.min(queryResult.data.length, SSR_LIST_LIMIT),
                computeItemKey: (index, item) => `${item.id}-${index}`,
                itemContent: (index, item) =>
                    getActivitiesItemContent(index, item, `${ScrollListKey.Activities}:for-you`),
            }}
            NoResultsFallbackProps={{
                className: 'mt-20',
            }}
        />
    );
}
