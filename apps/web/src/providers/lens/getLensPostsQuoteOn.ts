import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize, PostReferenceType } from '#/providers/lens/lensEnums.js';
import { fetchLensPostReferences } from '#/providers/lens/lensPostQueryApi.js';

export async function getLensPostsQuoteOn(postId: string, indicator?: PageIndicator) {
    const result = await fetchLensPostReferences({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        referencedPost: postId,
        referenceTypes: [PostReferenceType.QuoteOf],
    });
    if (!result) throw new Error('No one likes this post yet.');
    const posts = result.items.map(formatLensPostV3);
    return createPageable(
        posts,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
