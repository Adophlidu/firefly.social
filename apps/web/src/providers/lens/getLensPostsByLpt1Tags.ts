import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { compact } from 'lodash-es';

import type { Ltp1TagsFilter } from '#/helpers/ltp1Queries.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { filterFeedsV3, formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize, PostType } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/**
 * Fetch posts matching a tag filter (`all` or `oneOf`), in reverse-chronological
 * order (SDK default), top-level posts and quotes only. The Comments-tab query behind every Orb comment surface
 * (Polymarket event, perps, token) — the per-surface filters come from
 * `helpers/ltp1Queries.ts`.
 */
export async function getLensPostsByLpt1Tags(
    tags: Ltp1TagsFilter,
    indicator?: PageIndicator,
): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPosts({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        filter: {
            // Replies nest under their parent (`OrbReplies`); a reply that carries LTP-1 tags would
            // otherwise come back as its own item and render its parent a second time.
            postTypes: [PostType.Root, PostType.Quote],
            metadata: { tags },
        },
    });

    return createPageable(
        filterFeedsV3(compact(result.items)).map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
