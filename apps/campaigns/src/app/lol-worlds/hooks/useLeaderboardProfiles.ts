'use client';

import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { LeaderboardEntry } from '#/app/lol-worlds/services/points/types.js';
import { fetchWalletProfiles } from '#/app/lol-worlds/services/profiles/fetchWalletProfiles.js';

/**
 * Attaches social identity to a leaderboard page: one batched
 * profileinfo/list POST per page (5-min cache). Entries keep their address
 * identity when the lookup fails or returns nothing.
 */
export function useLeaderboardProfiles(items: LeaderboardEntry[] | undefined): LeaderboardEntry[] | undefined {
    const addresses = useMemo(
        () => [...new Set((items ?? []).map((item) => item.depositAddress).filter((address) => !!address))],
        [items],
    );
    // Sorted copy so the query key is page-order independent.
    const key = useMemo(() => [...addresses].sort(), [addresses]);

    const query = useQuery({
        queryKey: ['lol-worlds', 'leaderboard-profiles', key],
        enabled: addresses.length > 0,
        staleTime: 1000 * 60 * 5,
        queryFn: ({ signal }) => fetchWalletProfiles(addresses, signal),
    });

    return useMemo(() => {
        if (!items || !query.data) return items;
        return items.map((item) => {
            const profile = query.data.get(item.depositAddress.toLowerCase());
            if (!profile) return item;
            return { ...item, displayName: profile.displayName, handle: profile.handle, avatar: profile.avatar };
        });
    }, [items, query.data]);
}
