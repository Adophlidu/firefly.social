import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { uniqWith } from 'lodash-es';

import { isSamePost } from '#/helpers/isSamePost.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensPostV3 } from '#/providers/lens/formatLensPost.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensPosts } from '#/providers/lens/lensPostQueryApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function getLensCollectedPostsByProfileId(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Post, PageIndicator>> {
    const result = await fetchLensPosts({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        filter: {
            metadata: null,
            collectedBy: {
                account: safeEvmAddress(profileId),
            },
        },
    });

    const posts = uniqWith(result.items.map(formatLensPostV3), isSamePost);
    return createPageable(
        posts,
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
