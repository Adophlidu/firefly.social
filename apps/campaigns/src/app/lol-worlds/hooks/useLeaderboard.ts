'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useContestProfile } from '#/app/lol-worlds/hooks/useContestProfile.js';
import { fetchLeaderboardPage, LEADERBOARD_PAGE_SIZE } from '#/app/lol-worlds/services/points/index.js';

/** One leaderboard page; `keepPreviousData` avoids pagination flicker. */
export function useLeaderboardPage(page: number) {
    // Cached by react-query — no extra request; supplies the entry id that
    // marks the signed-in participant's row (identity is the trading address,
    // not the daily proxy address). Null for logged-out visitors — no YOU row.
    const { profile } = useContestProfile();
    const myEntryId = profile?.entryId ?? null;

    const query = useQuery({
        queryKey: ['lol-worlds', 'points-rank', page],
        queryFn: ({ signal }) => fetchLeaderboardPage(page, LEADERBOARD_PAGE_SIZE, signal),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
    });

    const items = query.data?.items.map((item) => ({
        ...item,
        isMe: myEntryId !== null && item.entryId === myEntryId,
    }));

    return {
        items,
        totalCount: query.data?.totalCount ?? 0,
        totalPages: query.data?.totalPages ?? 1,
        isLoading: query.isLoading,
    };
}
