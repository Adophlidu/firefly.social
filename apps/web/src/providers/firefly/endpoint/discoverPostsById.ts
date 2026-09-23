import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { isZero } from '@dimensiondev/web3/numbers';
import urlcat from 'urlcat';

import { formatFarcasterPostFromFirefly } from '#/providers/farcaster/formatFarcasterPostFromFirefly.js';
import { resolveFidFromAbnormalFarHandle } from '#/providers/farcaster/isAbnormalFarHandle.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { normalizeCasts } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CastsResponse } from '#/providers/types/Firefly.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

export async function discoverPostsById(
    profileId: string,
    indicator?: PageIndicator,
    signal?: AbortSignal,
): Promise<Pageable<Post, PageIndicator>> {
    return farcasterSessionHolder.withSession(async (_session) => {
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/timeline/farcaster');
        const fid = resolveFidFromAbnormalFarHandle(profileId) || profileId;
        const response = await fireflySessionHolder.fetchWithSession<CastsResponse>(url, {
            method: 'POST',
            body: JSON.stringify({
                size: 25,
                needRootParentHash: true,
                sourceFid: fid,
                cursor: indicator?.id && !isZero(indicator.id) ? indicator.id : undefined,
            }),
            signal,
        });
        const { casts, cursor } = resolveFireflyResponseData(response);
        const posts = normalizeCasts(casts).map((x) => formatFarcasterPostFromFirefly(x));

        return createPageable(
            posts,
            createIndicator(indicator),
            cursor ? createNextIndicator(indicator, cursor) : undefined,
        );
    }, true);
}
