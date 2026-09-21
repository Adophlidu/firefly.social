import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { PageSize, PostReactionType } from '#/providers/lens/lensEnums.js';
import { fetchLensPostReactions } from '#/providers/lens/lensPostEngagementApi.js';

export async function getLensLikeReactors(postId: string, indicator?: PageIndicator) {
    const result = await fetchLensPostReactions({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        post: postId,
        filter: {
            anyOf: [PostReactionType.Upvote],
        },
    });
    if (!result) throw new Error('No one likes this post yet.');
    const profiles = result.items.map((item) => formatLensProfileV3(item.account));
    return createPageable(
        profiles,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
