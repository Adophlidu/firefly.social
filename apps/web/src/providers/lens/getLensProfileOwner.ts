import { memoizePromise } from '@dimensiondev/utils/memoizePromise';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { fetchLensAccount } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

const fetchAccountOwner = memoizePromise(
    async (address: string) => {
        const account = await fetchLensAccount({ address: safeEvmAddress(address) });
        return account?.owner || null;
    },
    (address) => address.toLowerCase(),
);

export async function getLensProfileOwner(profile: Profile): Promise<string | null> {
    if (isValidAddressEthereum(profile.ownedBy?.address)) {
        return profile.ownedBy.address;
    }

    return fetchAccountOwner(profile.profileId);
}
