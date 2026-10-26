import { NotFoundError } from '@dimensiondev/utils/error';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { parseLensRouteId } from '#/helpers/lensRouteId.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { getAccountWithStatsByHandle } from '#/providers/lens/getAccountWithStats.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import { fetchLensAccount } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

/**
 * @param handle - a global local name (`foo`), a route id with a custom namespace
 * (`foo:0x<namespace>`, see `formatLensRouteId`), or an account address for accounts without a username.
 */
export async function getLensProfileByHandle(handle: string, includeGraphStats?: boolean): Promise<Profile> {
    const { handle: localName, namespace } = parseLensRouteId(handle);
    // An address identifies the account on its own; a namespace next to it is irrelevant.
    if (isValidAddressEthereum(localName)) return getLensProfileById(localName, includeGraphStats);
    if (includeGraphStats) return getAccountWithStatsByHandle(localName.toLowerCase(), namespace);

    const result = await fetchLensAccount({ username: { localName: localName.toLowerCase(), namespace } });
    if (!result) throw new NotFoundError('No profile found');

    return formatLensProfileV3(result);
}
