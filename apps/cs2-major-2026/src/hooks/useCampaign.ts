'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LEADERBOARD_PAGE_SIZE } from '#/constants/cs2Config.js';
import { ACCOUNT_QUERY_KEY } from '#/hooks/useAccountQuerySync.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useLoginState } from '#/hooks/useLogin.js';
import type { BracketData } from '#/services/bracket/types.js';
import { fetchLeaderboardPage, joinCs2Major } from '#/services/cs2Major/index.js';
import { fetchDailyTasks, fetchRewards } from '#/services/polymarket/index.js';

/** Prefix of the `/v1/cs2-major/state` query; the provider appends the token. */
export const CS2_STATE_QUERY_KEY = ['cs2-major', 'state'] as const;
const LEADERBOARD_QUERY_KEY = ['cs2-major', 'leaderboard'] as const;

/** Served by this app's route under the basePath (the embed proxies the same path). */
const BRACKET_URL = '/cs2-iframe/api/bracket';

export function useBracket() {
    return useQuery({
        queryKey: ['cs2-major', 'bracket'],
        queryFn: async ({ signal }): Promise<BracketData> => {
            const response = await fetch(BRACKET_URL, { signal });
            if (!response.ok) throw new Error(`Bracket request failed (${response.status})`);
            return (await response.json()) as BracketData;
        },
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 30,
    });
}

/** One board page plus the caller's pinned row (`self`), which depends on the token. */
export function useLeaderboardPage(page: number) {
    const { data: token } = useLoginState();
    return useQuery({
        queryKey: [...LEADERBOARD_QUERY_KEY, page, token ?? null],
        enabled: token !== undefined,
        queryFn: ({ signal }) => fetchLeaderboardPage(page, LEADERBOARD_PAGE_SIZE, signal),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 60,
    });
}

export function useMyRewards() {
    const { polymarketAddress } = useGlobalData();
    return useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'rewards', polymarketAddress],
        enabled: !!polymarketAddress,
        queryFn: ({ signal }) => fetchRewards(polymarketAddress!, undefined, signal),
        staleTime: 1000 * 60,
    });
}

export function useDailyTasks() {
    const { polymarketAddress } = useGlobalData();
    return useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'daily-tasks', polymarketAddress],
        enabled: !!polymarketAddress,
        queryFn: ({ signal }) => fetchDailyTasks(polymarketAddress!, signal),
        staleTime: 1000 * 60,
    });
}

export function useJoinActivity() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => joinCs2Major(),
        onSuccess: () => {
            // A first-time joiner may just have been given a Polymarket account, so the
            // address and everything keyed on it refetch.
            void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: CS2_STATE_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: LEADERBOARD_QUERY_KEY });
        },
    });
}
