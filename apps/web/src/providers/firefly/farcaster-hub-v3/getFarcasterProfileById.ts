import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatFarcasterProfileFromFirefly } from '#/providers/farcaster/formatFarcasterProfileFromFirefly.js';
import { getFarcasterFriendship } from '#/providers/firefly/farcaster-hub-v3/getFarcasterFriendship.js';
import { normalizeUser } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { UserResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getFarcasterProfileById(profileId: string, viewerFid?: string) {
    const response = await fireflySessionHolder.fetch<UserResponse>(
        urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/user/profile', {
            fid: profileId,
            sourceFid: viewerFid,
            needFollowingCount: true,
        }),
    );
    const user = normalizeUser(resolveFireflyResponseData(response));
    const friendship = viewerFid ? await getFarcasterFriendship(viewerFid, profileId) : null;
    return formatFarcasterProfileFromFirefly({ ...user, ...friendship });
}
