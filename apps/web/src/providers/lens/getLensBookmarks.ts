import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensPostBookmarks } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function getLensBookmarks(indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPostBookmarks({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
    });
    const posts = result.items.map(formatLensPostV3);
    return createPageable(
        posts,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
