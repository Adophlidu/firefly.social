import { NotFoundError } from '@dimensiondev/utils/error';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { getAccountWithStatsById } from '#/providers/lens/getAccountWithStats.js';
import { fetchLensAccount } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensProfileById(profileId: string, includeGraphStats?: boolean): Promise<Profile> {
    if (includeGraphStats) {
        return getAccountWithStatsById(profileId);
    }
    const result = await fetchLensAccount({ address: safeEvmAddress(profileId) });
    if (!result) throw new NotFoundError('No profile found');

    return formatLensProfileV3(result);
}
