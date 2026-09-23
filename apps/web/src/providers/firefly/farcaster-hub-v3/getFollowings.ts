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

import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { ensureFollowersIsNotEmpty } from '#/providers/firefly/farcaster-hub-v3/ensureFollowersIsNotEmpty.js';
import { normalizeUsersPage, type UsersPageV3 } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { Response } from '#/providers/types/Firefly.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function getFollowings(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Profile, PageIndicator>> {
    return farcasterSessionHolder.withSession(async (session) => {
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/followings', {
            fid: profileId,
            size: 10,
            cursor: indicator?.id,
            sourceFid: session?.profileId,
        });
        const response = await fireflySessionHolder.fetch<Response<UsersPageV3 | null>>(url);
        const { list, next_cursor } = normalizeUsersPage(resolveFireflyResponseData(response));

        if (!list) {
            return createPageable(EMPTY_LIST, createIndicator(indicator));
        }

        return createPageable(
            ensureFollowersIsNotEmpty(list),
            createIndicator(indicator),
            next_cursor ? createNextIndicator(indicator, next_cursor) : undefined,
        );
    });
}
