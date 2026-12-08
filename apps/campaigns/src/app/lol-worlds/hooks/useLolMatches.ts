'use client';

import { useQuery } from '@tanstack/react-query';

import { fetchLolMatches } from '#/app/lol-worlds/services/markets/sportsList.js';

/** LoL match list — refreshed every 30 s while the tab is visible. */
export function useLolMatches() {
    return useQuery({
        queryKey: ['lol-worlds', 'lol-matches'],
        queryFn: ({ signal }) => fetchLolMatches(signal),
        staleTime: 1000 * 30,
        refetchInterval: 1000 * 30,
    });
}
