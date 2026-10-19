'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useGlobalData } from '#/hooks/useGlobalData.js';
import { useLoginState } from '#/hooks/useLogin.js';
import { fetchPointsProfile } from '#/services/points/index.js';

export const CONTEST_PROFILE_QUERY_KEY = ['lol-worlds', 'points-profile'];

/**
 * My contest profile. Gated on login + proxy address: null while logged out
 * (components render the logged-out state), undefined-shaped `data: null` when
 * the address has not joined yet.
 */
export function useContestProfile() {
    const { polymarketAddress } = useGlobalData();
    const loginState = useLoginState();

    const query = useQuery({
        queryKey: [...CONTEST_PROFILE_QUERY_KEY, polymarketAddress],
        enabled: !!polymarketAddress,
        queryFn: ({ signal }) => fetchPointsProfile(polymarketAddress as string, signal),
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 60,
    });

    return {
        /** undefined = still resolving; null = resolved, not joined. */
        profile: polymarketAddress ? query.data : null,
        isLoading: !!loginState.data && !!polymarketAddress ? query.isLoading : loginState.isLoading,
        refetch: query.refetch,
    };
}

/** Invalidates the profile after join / balance-affecting actions. */
export function useInvalidateContestProfile() {
    const queryClient = useQueryClient();
    return () => queryClient.invalidateQueries({ queryKey: CONTEST_PROFILE_QUERY_KEY });
}
