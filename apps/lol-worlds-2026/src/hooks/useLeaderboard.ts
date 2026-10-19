'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useGlobalData } from '#/hooks/useGlobalData.js';
import { fetchPointsRankPage, LEADERBOARD_PAGE_SIZE } from '#/services/points/index.js';

/** One leaderboard page; `keepPreviousData` avoids pagination flicker. */
export function useLeaderboardPage(page: number) {
    const { polymarketAddress } = useGlobalData();

    const query = useQuery({
        queryKey: ['lol-worlds', 'points-rank', page],
        queryFn: ({ signal }) => fetchPointsRankPage(page, LEADERBOARD_PAGE_SIZE, signal),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
    });

    const me = polymarketAddress?.toLowerCase() ?? null;
    const items = query.data?.items.map((item) => ({
        ...item,
        isMe: !!me && item.proxyAddress.toLowerCase() === me,
    }));

    return {
        items,
        totalCount: query.data?.totalCount ?? 0,
        totalPages: query.data?.totalPages ?? 1,
        isLoading: query.isLoading,
    };
}
