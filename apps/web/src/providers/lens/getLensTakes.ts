import { EMPTY_LIST } from '@dimensiondev/constants';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { compact } from 'lodash-es';

import { LTP1_TAKES_FILTER } from '#/helpers/ltp1/queries.js';
import { FIREFLY_LENS_APP_ADDRESS } from '#/helpers/takes/take.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { filterFeedsV3, formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize, PostType } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts, type LensPostsFilter } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** Lens rejects an `authors` filter outside 1–50 addresses. */
const MAX_LENS_AUTHORS = 50;

export type TakesQuery = { kind: 'discover' } | { kind: 'authors'; authors: readonly string[] };

/**
 * The `posts` filter of a Home or Profile Takes list: Takes (any of the six LTP-1
 * type tags) published by the Firefly app, top-level and quotes only. The `apps`
 * filter keeps every other app's posts out server-side, so pages never shrink.
 * Null when there is nothing to ask for (no authors).
 */
export function buildTakesPostsFilter(query: TakesQuery): LensPostsFilter | null {
    const base: LensPostsFilter = {
        apps: [FIREFLY_LENS_APP_ADDRESS],
        postTypes: [PostType.Root, PostType.Quote],
        metadata: { tags: LTP1_TAKES_FILTER },
    };
    switch (query.kind) {
        case 'discover':
            // No account-score floor (Android asks for >= 9000): the Firefly-managed accounts that
            // publish Takes all score far below it, so the floor leaves the feed empty.
            return base;
        case 'authors': {
            const authors = [...new Set(query.authors.map((author) => author.toLowerCase() as `0x${string}`))];
            if (!authors.length) return null;
            return { ...base, authors: authors.slice(0, MAX_LENS_AUTHORS) };
        }
    }
}

/** One page of Takes, newest first (the Lens default order). */
export async function getLensTakes(
    query: TakesQuery,
    indicator?: PageIndicator,
    signal?: AbortSignal,
): Promise<Pageable<Post, PageIndicator>> {
    const filter = buildTakesPostsFilter(query);
    if (!filter) return createPageable(EMPTY_LIST, createIndicator(indicator));

    const result = await fetchLensPosts({ cursor: ensureCursor(indicator), pageSize: PageSize.Ten, filter }, signal);
    return createPageable(
        filterFeedsV3(compact(result.items)).map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
