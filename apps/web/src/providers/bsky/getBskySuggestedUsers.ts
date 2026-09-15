import type { AppBskyActorDefs } from '@atproto/api';
import { SessionType, Source } from '@dimensiondev/enums';
import { createPageable, type Pageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import urlcat from 'urlcat';

import { queryClient } from '#/configs/queryClient.js';
import { STALE_TIMES } from '#/constants/query.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { BskyMethod } from '#/providers/bsky/bskyEnums.js';
import { formatBskyProfile } from '#/providers/bsky/formatBskyProfile.js';
import { getBskyProfilesByIds } from '#/providers/bsky/getBskyProfilesByIds.js';
import { bskySessionHolder } from '#/providers/bsky/SessionHolder.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

interface Options {
    category?: string;
    limit?: number;
    queryStats?: boolean;
    signal?: AbortSignal;
}

export async function getBskySuggestedUsers(
    indicator?: PageIndicator,
    { category, queryStats, limit = 20, signal }: Options = {},
): Promise<Pageable<Profile, PageIndicator | undefined>> {
    const session = getSessionFromStorage(SessionType.Bsky);
    if (!session || !bskySessionHolder.session) return createPageable([], indicator);

    const preferences = await queryClient.fetchQuery({
        queryKey: ['preferences', Source.Bsky, session.profileId],
        queryFn: ({ signal: querySignal }) =>
            bskySessionHolder.agent.getPreferences({
                signal: signal ? AbortSignal.any([signal, querySignal]) : querySignal,
            }),
        staleTime: STALE_TIMES.MINUTE_30,
    });

    const response = await bskySessionHolder.agent.sessionManager.fetchHandler(
        urlcat(`/xrpc/${BskyMethod.UnspeccedGetSuggestedUsers}`, { limit, category, cursor: indicator?.id }),
        {
            headers: {
                'X-Bsky-Topics': preferences?.interests?.tags?.join(',') || '',
                'Content-Type': 'application/json',
            },
            signal,
        },
    );
    if (!response.ok) {
        throw new Error(`Failed to fetch suggested users: ${response.statusText}`);
    }

    const result: { actors?: AppBskyActorDefs.ProfileViewDetailed[] } = await response.json();
    if (!result?.actors?.length) {
        return createPageable([], indicator);
    }

    const profiles = result.actors.map((x) => formatBskyProfile(x));
    const profilesWithStats = queryStats
        ? await runInSafeAsync(() =>
              getBskyProfilesByIds(
                  profiles.map((profile) => profile.profileId),
                  signal,
              ),
          )
        : undefined;
    signal?.throwIfAborted();
    if (!profilesWithStats?.length) {
        return createPageable(profiles, indicator);
    }

    return createPageable(
        profiles.map((profile) => {
            const profileWithStats = profilesWithStats.find((p) => p.profileId === profile.profileId);

            return {
                ...profile,
                followerCount: profileWithStats?.followerCount ?? profile.followerCount,
                followingCount: profileWithStats?.followingCount ?? profile.followingCount,
            };
        }),
        indicator,
    );
}
