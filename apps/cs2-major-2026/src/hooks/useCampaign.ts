'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LEADERBOARD_PAGE_SIZE } from '#/constants/cs2Config.js';
import { ACCOUNT_QUERY_KEY } from '#/hooks/useAccountQuerySync.js';
import { useGlobalData } from '#/hooks/useGlobalData.js';
import type { BracketData } from '#/services/bracket/types.js';
import {
    fetchActivityTask,
    fetchDailyTasks,
    fetchLeaderboardPage,
    fetchMyLeaderboardEntry,
    fetchRewards,
    joinActivity,
} from '#/services/polymarket/index.js';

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

export function useLeaderboardPage(page: number) {
    return useQuery({
        queryKey: ['cs2-major', 'leaderboard', page],
        queryFn: ({ signal }) => fetchLeaderboardPage(page, LEADERBOARD_PAGE_SIZE, signal),
        placeholderData: keepPreviousData,
        staleTime: 1000 * 60,
    });
}

export function useMyLeaderboardEntry() {
    const { polymarketAddress, activityId } = useGlobalData();
    return useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'leaderboard-entry', polymarketAddress, activityId],
        enabled: !!polymarketAddress,
        queryFn: ({ signal }) => fetchMyLeaderboardEntry(polymarketAddress!, activityId, signal),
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

/** The join flag behind the Join Now / Share Event switch. */
export function useActivityTask() {
    const { polymarketAddress } = useGlobalData();
    return useQuery({
        queryKey: [...ACCOUNT_QUERY_KEY, 'activity-task', polymarketAddress],
        enabled: !!polymarketAddress,
        queryFn: ({ signal }) => fetchActivityTask(polymarketAddress!, signal),
        staleTime: 1000 * 30,
    });
}

export function useJoinActivity() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => joinActivity(),
        onSuccess: () => {
            // A first-time joiner may just have been given a Polymarket account, so the
            // address and everything keyed on it refetch.
            void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: ['cs2-major', 'leaderboard'] });
        },
    });
}

/** Whether the signed-in user has joined; false while unknown or signed out. */
export function useHasJoined() {
    return !!useActivityTask().data?.is_join;
}
