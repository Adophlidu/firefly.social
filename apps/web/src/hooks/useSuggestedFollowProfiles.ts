'use client';

import { Source } from '@dimensiondev/enums';
import { mergeLists } from '@dimensiondev/utils/mergeLists';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { useQuery } from '@tanstack/react-query';
import { compact } from 'lodash-es';

import { STALE_TIMES } from '#/constants/query.js';
import { useCurrentProfilesAll } from '#/hooks/useCurrentProfile.js';
import { getSuggestedFollowsInCard } from '#/services/getSuggestedFollows.js';

// Lens is still skipped from the merged rows (see SuggestedFollowsCard); getLensSuggestedFollows
// works again via its seed-followers fallback, so re-adding it is a product follow-up.
const SUGGESTION_SOURCES = [Source.Bsky, Source.Farcaster] as const;
const GUIDE_ROW_LIMIT = 10;

/**
 * The platforms' own suggestion lists, merged, for the empty-Following guide and the signup card.
 * The key shares the `suggested-follows-lite` prefix so the follow-status cache patches of
 * `SetQueryDataForFollowProfile` apply to these rows too.
 */
export function useSuggestedFollowProfiles() {
    const profileAll = useCurrentProfilesAll();

    return useQuery({
        queryKey: [
            'suggested-follows-lite',
            'following-guide',
            ...SUGGESTION_SOURCES.map((source) => profileAll[source]?.profileId),
        ],
        staleTime: STALE_TIMES.MINUTE_30,
        queryFn: async () => {
            const lists = await Promise.allSettled(
                SUGGESTION_SOURCES.map((source) =>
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
