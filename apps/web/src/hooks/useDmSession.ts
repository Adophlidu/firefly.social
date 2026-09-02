'use client';

import { SessionType } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { queryClient } from '#/configs/queryClient.js';
import type { LensSession } from '#/providers/lens/Session.js';
import { getChannelCounters } from '#/providers/orb/chat/client.js';
import { useLensProfileStore } from '#/store/useProfileStore/useLensProfileStore.js';

// The conversations themselves live in the standalone DM app (apps/dm), embedded on /messages and
// in the floating panel. What stays here is what has to keep working on every other page: the DM
// identity and the sidebar's unread badge, which polls on its own rather than depending on an
// iframe being mounted.

const DM_QUERY_ROOT = 'dm';

const dmKeys = {
    root: (account: string) => [DM_QUERY_ROOT, account.toLowerCase()] as const,
    counters: (account: string) => [...dmKeys.root(account), 'counters'] as const,
};

/**
 * Refresh the sidebar badge after a DM surface closes.
 *
 * Conversations are read inside the iframe's own query client, so nothing here learns that the
 * unread count dropped; without this the badge keeps the pre-visit number for up to one poll
 * interval. Account-agnostic on purpose — the signed-in account may have changed inside the frame.
 */
export function invalidateDmCounters() {
    void queryClient.invalidateQueries({ queryKey: [DM_QUERY_ROOT] });
}

export function useActiveDmIdentity() {
    const profile = useLensProfileStore.use.currentProfile();
    const session = useLensProfileStore.use.currentProfileSession();

    return useMemo(() => {
        if (session?.type !== SessionType.Lens) return null;
        const lensSession = session as LensSession;
        if (!lensSession.address || !lensSession.token) return null;

        return {
            account: lensSession.address,
            profileId: lensSession.profileId,
            profile,
        };
    }, [profile, session]);
}

// DM authenticates with the global Lens session token, so a logged-in Lens account is already
// authenticated — there is no separate Orb sign-in step. Consumers that gate on authentication
// (sidebar badge, messages page) derive from the active Lens identity in one place.
export function useAuthenticatedDmAccount() {
    const identity = useActiveDmIdentity();
    const account = identity?.account;
    return { identity, account, authenticatedAccount: account };
}

export function useDmCounters(account: string | undefined) {
    return useQuery({
        queryKey: dmKeys.counters(account ?? '__signed-out__'),
        queryFn: () => getChannelCounters(account as string),
        enabled: Boolean(account),
        refetchInterval: 5 * 60_000,
        refetchIntervalInBackground: false,
        staleTime: 15_000,
    });
}
