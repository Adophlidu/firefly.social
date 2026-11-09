import type { SocialSource } from '@dimensiondev/enums';

import type { Profile } from '#/providers/types/SocialMedia.js';

export interface PartitionedSuggestedFollows {
    toFollow: Profile[];
    following: Profile[];
    needsBinding: Profile[];
}

/** Splits the suggestion list for Follow all: only a source the viewer has an account on can be followed in bulk. */
export function partitionSuggestedFollows(
    profiles: readonly Profile[],
    boundSources: ReadonlySet<SocialSource>,
): PartitionedSuggestedFollows {
    const result: PartitionedSuggestedFollows = { toFollow: [], following: [], needsBinding: [] };
    for (const profile of profiles) {
        if (profile.viewerContext?.following) result.following.push(profile);
        else if (boundSources.has(profile.source)) result.toFollow.push(profile);
        else result.needsBinding.push(profile);
    }

    return result;
}
