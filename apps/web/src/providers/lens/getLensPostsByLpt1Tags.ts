import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { compact } from 'lodash-es';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { filterFeedsV3, formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/**
 * Fetch Firefly Orb comments matching ALL of `tags`, in reverse-chronological
 * order (SDK default). The Comments-tab query behind every Orb comment surface
 * (Polymarket event, perps, token) — the per-surface tag sets come from
 * `helpers/lpt1.ts` (Polymarket) and `helpers/ltp1.ts` (perps, token).
 */
export async function getLensPostsByLpt1Tags(
    tags: string[],
    indicator?: PageIndicator,
): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPosts({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        filter: {
            metadata: {
                tags: { all: tags },
            },
        },
    });

    return createPageable(
        filterFeedsV3(compact(result.items)).map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
