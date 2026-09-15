import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { PostType } from '@lens-protocol/client';
import { fetchPosts } from '@lens-protocol/client/actions';
import { compact } from 'lodash-es';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { filterFeedsV3, formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { getLensClient } from '#/providers/lens/getLensClient.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import type { DiscoverPostsOptions, Post } from '#/providers/types/SocialMedia.js';

export async function discoverLensPosts(
    indicator?: PageIndicator,
    options?: DiscoverPostsOptions,
): Promise<Pageable<Post, PageIndicator>> {
    const result = await ensureLensResult(
        fetchPosts(getLensClient(options?.withSession !== false), {
            cursor: ensureCursor(indicator),
            pageSize: indicator?.size && indicator.size <= 10 ? PageSize.Ten : PageSize.Fifty,
            // Align with iOS discover feed: only root posts + quotes from
            // accounts with a Lens account score of at least 9000, which
            // filters out low-quality/spam content from the discover stream.
            filter: {
                accountScore: { atLeast: 9000 },
                postTypes: [PostType.Root, PostType.Quote],
            },
        }),
    );

    if (!result) return createPageable([], createIndicator(indicator));

    const posts = filterFeedsV3(compact(result.items)).map(formatLensPostV3);
    return createPageable(
        posts,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
