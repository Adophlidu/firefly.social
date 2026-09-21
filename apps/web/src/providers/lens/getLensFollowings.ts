import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensFollowing } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensFollowings(profileId: string, indicator?: PageIndicator): Promise<Pageable<Profile>> {
    const result = await fetchLensFollowing({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        account: safeEvmAddress(profileId),
    });

    return createPageable(
        result.items.map((x) => formatLensProfileV3(x.following)),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
