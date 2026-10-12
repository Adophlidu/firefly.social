import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import {
    PageSize,
    PostReferenceType,
    PostVisibilityFilter,
    ReferenceRelevancyFilter,
} from '#/providers/lens/lensEnums.js';
import { fetchLensPostReferences } from '#/providers/lens/lensPostQueryApi.js';

export async function getLensHiddenComments(postId: string, indicator?: PageIndicator) {
    const result = await fetchLensPostReferences({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        referenceTypes: [PostReferenceType.CommentOn],
        referencedPost: postId,
        relevancyFilter: ReferenceRelevancyFilter.NotRelevant,
        visibilityFilter: PostVisibilityFilter.Visible,
    });

    if (!result) throw new Error('No comments found');

    return createPageable(
        result.items.map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
