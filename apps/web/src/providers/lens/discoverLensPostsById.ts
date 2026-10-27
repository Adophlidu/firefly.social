import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { compact } from 'lodash-es';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostByFeedV3 } from '#/providers/lens/formatLensPost.js';
import { TimelineEventItemType } from '#/providers/lens/lensEnums.js';
import { fetchLensTimeline } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function discoverLensPostsById(
    profileId: string,
    indicator?: PageIndicator,
    signal?: AbortSignal,
): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensTimeline(
        {
            cursor: ensureCursor(indicator),
            filter: {
                eventType: [TimelineEventItemType.Post, TimelineEventItemType.Quote, TimelineEventItemType.Repost],
            },
            account: safeEvmAddress(profileId),
        },
        signal,
    );

    const posts = compact(result.items.map(formatLensPostByFeedV3)).filter(
        (post) => !post.author.viewerContext?.muting && !post.hasReported,
    );
    return createPageable(
        posts,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
