import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { createLensQualityFilter } from '#/providers/lens/createLensQualityFilter.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

function resolveLensPageSize(size?: number) {
    return size && size <= 10 ? PageSize.Ten : PageSize.Fifty;
}

export async function searchLensPosts(q: string, indicator?: PageIndicator): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPosts({
        cursor: ensureCursor(indicator),
        pageSize: resolveLensPageSize(indicator?.size),
        filter: {
            ...createLensQualityFilter(),
            metadata: null,
            searchQuery: q,
        },
    });
    return createPageable(
        result.items.map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
