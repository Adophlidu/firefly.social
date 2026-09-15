import {
    createIndicator,
    createNextIndicator,
    createPageable,
    type Pageable,
    type PageIndicator,
} from '@dimensiondev/utils/pageable';

import { ensureCursor } from '#/providers/lens/ensureCursor.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { AccountsOrderBy, PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensAccounts } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function searchLensProfiles(
    q: string,
    indicator?: PageIndicator,
): Promise<Pageable<Profile, PageIndicator>> {
    const result = await fetchLensAccounts({
        cursor: ensureCursor(indicator),
        pageSize: PageSize.Fifty,
        orderBy: AccountsOrderBy.BestMatch,
        filter: {
            searchBy: { localNameQuery: q },
        },
    });
    return createPageable(
        result.items.map(formatLensProfileV3),
        createIndicator(indicator),
        result.pageInfo.next ? createNextIndicator(indicator, result.pageInfo.next) : undefined,
    );
}
