'use client';

import { PredictionPlatform } from '@dimensiondev/enums';
import { SportRecommendationsSkeleton } from '@dimensiondev/ui/SportRecommendationsSkeleton';
import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { useSelectedLayoutSegment } from 'next/navigation.js';
import { memo, type ReactNode, useMemo } from 'react';

import { SportRecommendationsSidebar } from '#/components/Prediction/Sport/SportRecommendationsSidebar.js';
import { STALE_TIMES } from '#/constants/query.js';
import { formatPolymarketSportsEventForUI } from '#/helpers/prediction/category/formatPolymarketSportsEventForUI.js';
import { useFireflyAccountId } from '#/hooks/useFireflyAccountId.js';
import { useIsLogin } from '#/hooks/useIsLogin.js';
import { useIsLoginFirefly } from '#/hooks/useIsLoginFirefly.js';
import { getEventDetail } from '#/providers/firefly/prediction/getEventDetail.js';
import { getSportRecommendationsResult } from '#/providers/firefly/prediction/getSportRecommendations.js';

interface SportRecommendationsSidebarLoaderProps {
    id?: string;
    advertisement?: ReactNode;
    fallback?: ReactNode;
}

export const SportRecommendationsSidebarLoader = memo(function SportRecommendationsSidebarLoader({
    id,
    advertisement,
    fallback,
}: SportRecommendationsSidebarLoaderProps) {
    const segmentId = useSelectedLayoutSegment();
    const resolvedId = id ?? (segmentId ? decodeURIComponent(segmentId) : '');
    const isLogin = useIsLogin();
    const isLoginFirefly = useIsLoginFirefly();
    const isLoggedIn = isLogin || isLoginFirefly;
    const fireflyAccountId = useFireflyAccountId();
    // fetch event detail to get sport data (league, gameId, tags)
    const { data: detail, isLoading: detailLoading } = useQuery({
        queryKey: ['prediction', 'sidebar-event-detail', resolvedId],
        enabled: isLoggedIn && !!resolvedId,
        staleTime: STALE_TIMES.MINUTE_5,
        placeholderData: keepPreviousData,
        queryFn: resolvedId
            ? () => getEventDetail(PredictionPlatform.Polymarket, { id: resolvedId, isMutil: false })
            : skipToken,
    });

    const sportData = detail?.sportData;
    const leagueSlug = sportData?.leagueSlug;

    const sportTagSlugs = useMemo(() => {
        if (!detail?.tags) return undefined;
        return detail.tags
            .filter((tag) => {
                const slug = tag.slug?.toLowerCase();
                return slug && !['sports', 'games'].includes(slug);
            })
            .map((tag) => tag.slug!.toLowerCase());
    }, [detail?.tags]);

    // fetch recommendations based on sport data
    const { data: result, isLoading: recommendationsLoading } = useQuery({
        queryKey: ['prediction', 'sidebar-recommendations', resolvedId, leagueSlug, fireflyAccountId],
        enabled: isLoggedIn && !!resolvedId && !!sportData?.gameId,
        staleTime: STALE_TIMES.MINUTE_5,
        placeholderData: keepPreviousData,
        queryFn:
            resolvedId && sportData?.gameId
                ? () => getSportRecommendationsResult(leagueSlug, sportData.gameId, sportTagSlugs)
                : skipToken,
    });

    const recommendations = useMemo(
        () => (result?.events || []).filter((event) => !!formatPolymarketSportsEventForUI(event)).slice(0, 5),
        [result?.events],
    );

    const isLoading = detailLoading || recommendationsLoading;

    if (!isLoggedIn) return <>{fallback ?? null}</>;
    if (!isLoading && (!sportData || !recommendations.length)) return <>{fallback ?? null}</>;

    // The advertisement is independent of the recommendations query, so render it
    // right away and only skeleton the "You might like" list while it loads.
    return (
        <>
            {advertisement}
            {isLoading ? (
                <SportRecommendationsSkeleton />
            ) : (
                <SportRecommendationsSidebar
                    categorySlug={result?.categorySlug || leagueSlug || 'live'}
                    events={recommendations}
                />
            )}
        </>
    );
});
