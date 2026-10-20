'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { useContestProfile } from '#/hooks/useContestProfile.js';
import { useLoginState } from '#/hooks/useLogin.js';
import { fetchLeaderboardPage, LEADERBOARD_PAGE_SIZE } from '#/services/points/index.js';

/** One leaderboard page; `keepPreviousData` avoids pagination flicker. */
export function useLeaderboardPage(page: number) {
    // Cached by react-query — no extra request; supplies the entry id that
    // marks the signed-in participant's row (identity is the trading address,
    // not the daily proxy address).
    const { profile } = useContestProfile();
    const myEntryId = profile?.entryId ?? null;
    // The leaderboard endpoint is JWT-authed, so the list only exists for
    // signed-in sessions; logged-out visitors get the login prompt instead.
    const loginState = useLoginState();

    const query = useQuery({
        queryKey: ['lol-worlds', 'points-rank', page],
        enabled: !!loginState.data,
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
