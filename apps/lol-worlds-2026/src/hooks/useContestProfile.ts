'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useLoginState } from '#/hooks/useLogin.js';
import { fetchContestMe, fetchLeaderboardSelf } from '#/services/points/index.js';

export const CONTEST_PROFILE_QUERY_KEY = ['lol-worlds', 'contest-me'];
export const LEADERBOARD_SELF_QUERY_KEY = ['lol-worlds', 'leaderboard-self'];

/**
 * My contest entry: `/v1/lol-worlds/me` for status + stats, with rank + gap
 * spliced in from the leaderboard's `self` (the only place the backend exposes
 * them). Registration is instantly active, so a slow poll suffices.
 *
 * `profile` is undefined while resolving and null when not joined.
 */
export function useContestProfile() {
    const loginState = useLoginState();
    const isLoggedIn = !!loginState.data;

    const meQuery = useQuery({
        queryKey: CONTEST_PROFILE_QUERY_KEY,
        enabled: isLoggedIn,
        queryFn: ({ signal }) => fetchContestMe(signal),
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
    });

    const selfQuery = useQuery({
        queryKey: LEADERBOARD_SELF_QUERY_KEY,
        enabled: isLoggedIn && !!meQuery.data?.joined,
        queryFn: ({ signal }) => fetchLeaderboardSelf(signal),
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
    });

    // undefined while resolving, null when resolved-not-joined — consumers
    // distinguish the skeleton from the signup CTA on exactly that difference.
    const me = meQuery.data;
    const self = selfQuery.data;
    const merged =
        me && self && me.entryId !== null && self.entryId === me.entryId
            ? { ...me, rank: self.rank, rankGap: self.rankGap }
            : me;

    return {
        /** undefined = still resolving; null = resolved, not joined. */
        profile: isLoggedIn ? merged : null,
        isLoading: isLoggedIn ? meQuery.isLoading : loginState.isLoading,
        refetch: meQuery.refetch,
    };
}

/** Invalidates the profile after join / balance-affecting actions. */
export function useInvalidateContestProfile() {
    const queryClient = useQueryClient();
    return () => {
        void queryClient.invalidateQueries({ queryKey: CONTEST_PROFILE_QUERY_KEY });
        void queryClient.invalidateQueries({ queryKey: LEADERBOARD_SELF_QUERY_KEY });
    };
}
