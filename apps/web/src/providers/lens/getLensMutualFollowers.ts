import { SessionType } from '@dimensiondev/enums';
import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensFollowersYouKnow } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensMutualFollowers(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Profile, PageIndicator>> {
    const session = getSessionFromStorage(SessionType.Lens);

    if (!session?.profileId || isSameEthereumAddress(session.profileId, profileId))
        return createPageable([], createIndicator(indicator));

    const result = await fetchLensFollowersYouKnow({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        observer: session.profileId,
        target: safeEvmAddress(profileId),
    });

    return createPageable(
        result.items.map((x) => formatLensProfileV3(x.follower)),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
