import { createIndicator, createNextIndicator, createPageable, type PageIndicator } from '@dimensiondev/utils/pageable';
import { PostReferenceType } from '@lens-protocol/client';
import { fetchPostReferences } from '@lens-protocol/client/actions';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { getLensClient } from '#/providers/lens/getLensClient.js';
import { PageSize } from '#/providers/lens/lensEnums.js';

export async function getLensPostsQuoteOn(postId: string, indicator?: PageIndicator) {
    const result = await ensureLensResult(
        fetchPostReferences(getLensClient(), {
            cursor: ensureCursor(indicator),
            pageSize: PageSize.Fifty,
            referencedPost: postId,
            referenceTypes: [PostReferenceType.QuoteOf],
        }),
    );
    if (!result) throw new Error('No one likes this post yet.');
    const posts = result.items.map(formatLensPostV3);
    return createPageable(
        posts,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
