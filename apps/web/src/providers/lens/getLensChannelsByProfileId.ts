import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';
import { compact } from 'lodash-es';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { applyOptimisticLensChannelMemberships } from '#/providers/lens/applyOptimisticLensChannelMembership.js';
import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensChannelFromGroup } from '#/providers/lens/formatLensChannel.js';
import { GroupsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensGroups } from '#/providers/lens/lensGroupApi.js';
import type { Channel } from '#/providers/types/SocialMedia.js';

export async function getLensChannelsByProfileId(
    profileId: string,
    indicator?: PageIndicator,
): Promise<Pageable<Channel, PageIndicator>> {
    const result = await fetchLensGroups({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        orderBy: GroupsOrderBy.LatestFirst,
        filter: {
            member: safeEvmAddress(profileId),
        },
    });
    const channels = applyOptimisticLensChannelMemberships(
        compact(result.items.map((x) => (x.feed ? formatLensChannelFromGroup(x) : null))),
        profileId,
    );

    return createPageable(
        channels,
        createIndicator(indicator),
        result?.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
