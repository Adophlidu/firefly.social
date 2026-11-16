'use client';

import type { SocialSource } from '@dimensiondev/enums';
import { Source } from '@dimensiondev/enums';
import { mergeLists } from '@dimensiondev/utils/mergeLists';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { useQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

import { STALE_TIMES } from '#/constants/query.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { getSuggestedFollowsInCard } from '#/services/getSuggestedFollows.js';

// Signup-card default. Lens is not in it (see SuggestedFollowsCard), but passing Lens explicitly
// works: getLensSuggestedFollows serves via its seed-followers fallback.
const DEFAULT_SUGGESTION_SOURCES = [Source.Bsky, Source.Farcaster] as const;
const GUIDE_ROW_LIMIT = 10;

/**
 * The platforms' own suggestion lists, merged, for the empty-Following guide and the signup card.
 * Defaults to [Bsky, Farcaster] for the signup card; the guide passes the viewer's logged-in
 * sources so every row is followable there.
 * The key shares the `suggested-follows-lite` prefix so the follow-status cache patches of
 * `SetQueryDataForFollowProfile` apply to these rows too.
 */
export function useSuggestedFollowProfiles(sources?: readonly SocialSource[]) {
    const profileAll = useCurrentProfilesAll();
    const effectiveSources = sources ?? DEFAULT_SUGGESTION_SOURCES;

    return useQuery({
        queryKey: [
            'suggested-follows-lite',
            'following-guide',
            ...effectiveSources.map((source) => `${source}:${profileAll[source]?.profileId ?? 'signed-out'}`),
        ],
        enabled: effectiveSources.length > 0,
        staleTime: STALE_TIMES.MINUTE_30,
        queryFn: async () => {
            const lists = await Promise.allSettled(
                effectiveSources.map((source) =>
                    runInSafeAsync(() =>
                        getSuggestedFollowsInCard(source, { viewerId: profileAll[source]?.profileId }),
                    ),
                ),
            );
            return mergeLists(...compact(lists.map((x) => (x.status === 'fulfilled' ? x.value : [])))).slice(
                0,
                GUIDE_ROW_LIMIT,
            );
        },
    });
}
