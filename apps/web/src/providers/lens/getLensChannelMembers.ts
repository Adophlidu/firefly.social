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
import { fetchLensGroupMembers } from '#/providers/lens/lensGroupApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensChannelMembers(
    channelId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Profile, PageIndicator>> {
    const result = await fetchLensGroupMembers({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        group: safeEvmAddress(channelId),
    });

    return createPageable(
        result.items.map((x) => formatLensProfileV3(x.account)),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
