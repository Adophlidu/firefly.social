import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import urlcat from 'urlcat';

import { formatFarcasterPostFromFirefly } from '#/providers/farcaster/formatFarcasterPostFromFirefly.js';
import { farcasterSessionHolder } from '#/providers/farcaster/SessionHolder.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { CastsResponse } from '#/providers/types/Firefly.js';
import type { DiscoverPostsOptions, Post } from '#/providers/types/SocialMedia.js';
import { settings } from '#/settings/index.js';

/**
 * Discover Farcaster feed. Replaces discoverPosts (GET /v2/discover/farcaster/timeline)
 * with GET /v2/feed/discover/farcaster. Both delegate to the same getFarcasterFeedsV5.
 */
export async function discoverFarcasterFeed(
    indicator?: PageIndicator,
    signal?: AbortSignal,
    options?: DiscoverPostsOptions,
): Promise<Pageable<Post, PageIndicator>> {
    const session = options?.withSession === false ? null : farcasterSessionHolder.session;
    const query: Record<string, string | number | undefined> = {
        size: indicator?.size ?? 20,
        sourceFid: session?.profileId,
        needRootParentHash: 1,
    };
    if (indicator?.id) query.cursor = indicator?.id;
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/feed/discover/farcaster', query);
    const response = await fireflySessionHolder.fetch<CastsResponse>(url, { signal }, options);
    const data = resolveFireflyResponseData(response);
    const posts = data.casts.map((x) => formatFarcasterPostFromFirefly(x));

    return createPageable(
        posts,
        createIndicator(indicator),
        data.cursor ? createNextIndicator(indicator, data.cursor) : undefined,
    );
}
