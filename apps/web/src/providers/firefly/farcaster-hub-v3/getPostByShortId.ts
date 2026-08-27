import { NotFoundError } from '@dimensiondev/utils/error';
import urlcat from 'urlcat';

import { formatFarcasterPostFromFirefly } from '#/providers/farcaster/formatFarcasterPostFromFirefly.js';
import { normalizeCast } from '#/providers/firefly/farcaster-hub-v3/normalizeFarcasterHubV3.js';
import type { FireflyFetcher } from '#/providers/firefly/FireflyFetcher.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CastResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';

export async function getPostByShortId(
    shortId: string,
    handle: string,
    profileId?: string,
    fetcher: FireflyFetcher = fireflySessionHolder,
) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v3/farcaster-hub/cast', {
        hash: shortId,
        fid: profileId,
        needRootParentHash: true,
        hashHandle: handle,
    });
    const { data: cast } = await fetcher.fetch<CastResponse>(url);

    const post = cast ? formatFarcasterPostFromFirefly(normalizeCast(cast)) : null;
    if (!post) throw new NotFoundError('Post not found');
    return post;
}
