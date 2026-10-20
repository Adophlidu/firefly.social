'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { CONTEST_PROFILE_QUERY_KEY, LEADERBOARD_SELF_QUERY_KEY } from '#/hooks/useContestProfile.js';
import { registerContest } from '#/services/points/index.js';

/** Registers with the chosen deposit, then refetches the profile (active immediately). */
export function useJoinContest() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (initialDeposit: number) => registerContest(initialDeposit),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: CONTEST_PROFILE_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: LEADERBOARD_SELF_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: ['lol-worlds', 'points-rank'] });
        },
    });
}
