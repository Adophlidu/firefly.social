'use client';

import { fingerprintToken } from '@dimensiondev/utils/fingerprintToken';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ACCOUNT_QUERY_KEY, ensurePolymarketProxyAddress } from '#/app/cs2/campaign.js';
import { LEADERBOARD_PAGE_SIZE } from '#/app/cs2/constants/cs2Config.js';
import { useLoginState } from '#/app/cs2/hooks/campaignHooks.js';
import { useGlobalData } from '#/app/cs2/hooks/useGlobalData.js';
import type { BracketData } from '#/app/cs2/services/bracket/types.js';
import { fetchLeaderboardPage, joinCs2Major } from '#/app/cs2/services/cs2Major/index.js';
import { fetchRewards } from '#/app/cs2/services/polymarket/activity.js';
import { BASE_PATH } from '#/shared/site.js';

/** Prefix of the `/v1/cs2-major/state` query; the provider appends the token. */
export const CS2_STATE_QUERY_KEY = ['cs2-major', 'state'] as const;
const LEADERBOARD_QUERY_KEY = ['cs2-major', 'leaderboard'] as const;

/** `api/bracket/route.ts` of this campaign (the embed proxies the same path). */
const BRACKET_URL = `${BASE_PATH}/cs2/api/bracket`;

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
        queryKey: [...LEADERBOARD_QUERY_KEY, page, fingerprintToken(token ?? null)],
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

export function useJoinActivity() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => joinCs2Major(),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: CS2_STATE_QUERY_KEY });
            void queryClient.invalidateQueries({ queryKey: LEADERBOARD_QUERY_KEY });
            // Joining doesn't need a Polymarket account. Open one in the background and
            // refetch the address; it fails until the user has Privy wallets (FW-8436).
            ensurePolymarketProxyAddress()
                .catch(() => null)
                .finally(() => void queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY }));
        },
    });
}
