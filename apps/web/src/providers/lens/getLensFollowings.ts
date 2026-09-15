import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import type { Account } from '@lens-protocol/client';
import { fetchFollowing } from '@lens-protocol/client/actions';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { ensureLensResult } from '#/providers/lens/ensureLensResult.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { getLensClient } from '#/providers/lens/getLensClient.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensFollowings(profileId: string, indicator?: PageIndicator): Promise<Pageable<Profile>> {
    const result = await ensureLensResult(
        fetchFollowing(getLensClient(), {
            cursor: ensureCursor(indicator),
            pageSize: PageSize.Fifty,
            account: safeEvmAddress(profileId),
        }),
    );

    return createPageable(
        result.items.map((x) => formatLensProfileV3(x.following as Account)),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
