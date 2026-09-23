import { EMPTY_LIST } from '@dimensiondev/constants';
import type { Response } from '@dimensiondev/types/firefly';
import { createIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import urlcat from 'urlcat';

import { formatFarcasterProfileFromSuggestedFollow } from '#/providers/farcaster/formatFarcasterProfileFromSuggestedFollow.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { normalizeSuggestedFollowList } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { FarcasterSuggestedFollowUser } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getFarcasterSuggestFollows(indicator?: PageIndicator) {
    return farcasterSessionHolder.withSession(async (session) => {
        const response = await fireflySessionHolder.fetch<
            Response<
                | FarcasterSuggestedFollowUser[]
                | { suggestedFollowList?: FarcasterSuggestedFollowUser[]; cursor?: number }
            >
        >(
            urlcat(settings.FIREFLY_ROOT_URL, `/v3/farcaster-hub/suggested_follow_list`, {
                cursor: indicator?.id,
                sourceFid: session?.profileId,
            }),
        );
        if (!response.data) return createPageable(EMPTY_LIST, indicator);
        const { suggestedFollowList, cursor } = normalizeSuggestedFollowList(response.data);
        const profiles = suggestedFollowList.map((user) => formatFarcasterProfileFromSuggestedFollow(user));
        return createPageable(
            profiles,
            indicator,
            cursor === undefined ? undefined : createIndicator(indicator, `${cursor}`),
        );
    });
}
