import { EMPTY_LIST } from '@dimensiondev/constants';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { omitEmptyParams } from '#/helpers/omitEmptyParams.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { ensureFollowersIsNotEmpty } from '#/providers/firefly/farcaster-hub-v3/ensureFollowersIsNotEmpty.js';
import { normalizeUsersPage, type UsersPageV3 } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Response } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function getMutualFollowers(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Profile, PageIndicator>> {
    return farcasterSessionHolder.withSession(async (session) => {
        const size = 20;
        const params = omitEmptyParams({
            fid: profileId,
            size,
            cursor: indicator?.id,
            sourceFid: session?.profileId,
        });
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/followersmutual', params);
        const response = await fireflySessionHolder.fetch<Response<UsersPageV3 | null>>(url);
        const data = resolveFireflyResponseData(response);

        if (!data) {
            return createPageable(EMPTY_LIST, createIndicator(indicator), undefined, 0);
        }

        const { list, next_cursor } = normalizeUsersPage(data);

        return createPageable(
            ensureFollowersIsNotEmpty(list),
            createIndicator(indicator),
            next_cursor ? createNextIndicator(indicator, next_cursor) : undefined,
            data.total,
        );
    });
}
