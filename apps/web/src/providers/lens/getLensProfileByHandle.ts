import { NotFoundError } from '@dimensiondev/utils/error';

import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { getAccountWithStatsByHandle } from '#/providers/lens/getAccountWithStats.js';
import { fetchLensAccount } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getLensProfileByHandle(handle: string, includeGraphStats?: boolean): Promise<Profile> {
    if (includeGraphStats) return getAccountWithStatsByHandle(handle.toLowerCase());

    const result = await fetchLensAccount({ username: { localName: handle.toLowerCase() } });
    if (!result) throw new NotFoundError('No profile found');

    return formatLensProfileV3(result);
}
