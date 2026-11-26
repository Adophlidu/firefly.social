import { EMPTY_LIST } from '@dimensiondev/constants';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { compact } from 'lodash-es';

import { LTP1_TAKES_FILTER, type Ltp1TagsFilter } from '#/helpers/ltp1/queries.js';
import { FIREFLY_LENS_APP_ADDRESS } from '#/helpers/takes/take.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { filterFeedsV3, formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize, PostType } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts, type LensPostsFilter } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** Lens rejects an `authors` filter outside 1–50 addresses. */
const MAX_LENS_AUTHORS = 50;

/**
 * What a Takes list asks Lens for: Home "For you" (`discover`), Home "Following"
 * and the Firefly profile (`authors`), or the Takes tab of a prediction event,
 * perps market or token page (`surface`, with the page's filter from
 * `helpers/ltp1/queries.ts`).
 */
export type TakesQuery =
    | { kind: 'discover' }
    | { kind: 'authors'; authors: readonly string[] }
    | { kind: 'surface'; tags: Ltp1TagsFilter };

export interface TakesPostsRequest {
    filter: LensPostsFilter;
    pageSize: PageSize;
}

/**
 * The Lens `posts` request behind a Takes list; null when there is nothing to
 * ask for (no authors). Every list asks for top-level posts and quotes only:
 * replies nest under their parent (`TakeReplies`), and a reply that carried
 * LTP-1 tags would otherwise come back as its own item and render its parent a
 * second time.
 */
export function buildTakesPostsRequest(query: TakesQuery): TakesPostsRequest | null {
    const postTypes = [PostType.Root, PostType.Quote];

    switch (query.kind) {
        case 'surface':
            // No `apps` filter: a surface also lists legacy `lpt1` comments, most of which another
            // app (the old Orb comments) published, as plain comment cells. Takes are told apart on
            // the client (`toTakeListItem`). 50 per page, because the surface narrows on the client
            // (`useFilteredTakes`) and a small page would leave it sparse.
            return { filter: { postTypes, metadata: { tags: query.tags } }, pageSize: PageSize.Fifty };
        case 'discover':
        case 'authors': {
            // Feeds list Takes only, so the `apps` filter keeps every other app's posts out
            // server-side and pages never shrink on the client.
            const filter: LensPostsFilter = {
                apps: [FIREFLY_LENS_APP_ADDRESS],
                postTypes,
                metadata: { tags: LTP1_TAKES_FILTER },
            };
            // No account-score floor (Android asks for >= 9000): the Firefly-managed accounts that
            // publish Takes all score far below it, so the floor leaves the feed empty.
            if (query.kind === 'discover') return { filter, pageSize: PageSize.Ten };

            const authors = [...new Set(query.authors.map((author) => author.toLowerCase() as `0x${string}`))];
            if (!authors.length) return null;
            return { filter: { ...filter, authors: authors.slice(0, MAX_LENS_AUTHORS) }, pageSize: PageSize.Ten };
        }
    }
}

/** One page of a Takes list, newest first (the Lens default order). */
export async function getLensTakes(
    query: TakesQuery,
    indicator?: PageIndicator,
    signal?: AbortSignal,
): Promise<Pageable<Post, PageIndicator>> {
    const request = buildTakesPostsRequest(query);
    if (!request) return createPageable(EMPTY_LIST, createIndicator(indicator));

    const result = await fetchLensPosts(
        { cursor: ensureCursor(indicator), pageSize: request.pageSize, filter: request.filter },
        signal,
    );
    return createPageable(
        filterFeedsV3(compact(result.items)).map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
