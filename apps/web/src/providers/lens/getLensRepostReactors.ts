import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensWhoReferencedPost } from '#/providers/lens/lensPostEngagementApi.js';

export async function getLensRepostReactors(postId: string, indicator?: PageIndicator) {
    const result = await fetchLensWhoReferencedPost({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        post: postId,
        referenceTypes: ['REPOST_OF'],
    });
    if (!result) throw new Error('No one likes this post yet.');
    const profiles = result.items.map(formatLensProfileV3);
    return createPageable(
        profiles,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
