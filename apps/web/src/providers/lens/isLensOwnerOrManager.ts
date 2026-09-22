import { isSameEthereumAddress } from '@dimensiondev/web3/utils/isSameAddress';

import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { getLensProfileOwner } from '#/providers/lens/getLensProfileOwner.js';
import { ManagedAccountsVisibility, PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensAccountsAvailable } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function isLensOwnerOrManager(
    address: string,
    profile: Profile,
): Promise<{
    type: 'owner' | 'manager';
} | null> {
    const accountOwner = await getLensProfileOwner(profile);
    if (isSameEthereumAddress(address, accountOwner)) {
        return {
            type: 'owner',
        };
    }

    const { items } = await fetchLensAccountsAvailable({
        managedBy: safeEvmAddress(address),
        pageSize: PageSize.Fifty,
        includeOwned: false,
        hiddenFilter: ManagedAccountsVisibility.All,
    });
    if (items.some(({ account }) => isSameEthereumAddress(account.address, profile.profileId))) {
        return { type: 'manager' };
    }

    return null;
}
