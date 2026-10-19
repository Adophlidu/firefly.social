'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { CONTEST_PROFILE_QUERY_KEY } from '#/hooks/useContestProfile.js';
import { joinPointsContest } from '#/services/points/index.js';

/** Joins the contest with the chosen deposit, then refetches the profile. */
export function useJoinContest() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (initialDeposit: number) => joinPointsContest(initialDeposit),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: CONTEST_PROFILE_QUERY_KEY });
            queryClient.invalidateQueries({ queryKey: ['lol-worlds', 'points-rank'] });
        },
    });
}
