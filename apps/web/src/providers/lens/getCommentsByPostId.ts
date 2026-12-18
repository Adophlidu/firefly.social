import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import {
    PageSize,
    PostReferenceType,
    PostVisibilityFilter,
    ReferenceRelevancyFilter,
} from '#/providers/lens/lensEnums.js';
import { fetchLensPostReferences } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function getCommentsByPostId(
    postId: string,
    indicator?: PageIndicator,
    hasFilter = true,
    authors?: string[],
): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPostReferences({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        referencedPost: postId,
        referenceTypes: [PostReferenceType.CommentOn],
        relevancyFilter: hasFilter ? ReferenceRelevancyFilter.Relevant : ReferenceRelevancyFilter.All,
        visibilityFilter: hasFilter ? PostVisibilityFilter.Visible : PostVisibilityFilter.All,
        ...(authors?.length ? { authors: authors.map(safeEvmAddress) } : undefined),
    });

    return createPageable(
        result.items.map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
