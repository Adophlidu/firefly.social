import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { createLensQualityFilter } from '#/providers/lens/createLensQualityFilter.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize, PostType } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function getLensPostsByProfileId(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPosts({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        filter: {
            ...createLensQualityFilter(),
            metadata: null,
            authors: [safeEvmAddress(profileId)],
            postTypes: [PostType.Root, PostType.Repost, PostType.Quote],
        },
    });

    return createPageable(
        result.items.map(formatLensPostV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
