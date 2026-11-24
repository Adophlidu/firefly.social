import { safeEvmAddress } from '#/helpers/safeEvmAddress.js';
import { formatLensProfileV3 } from '#/providers/lens/formatLensProfile.js';
import { ManagedAccountsVisibility, PageSize } from '#/providers/lens/lensEnums.js';
import { fetchLensAccountsAvailable } from '#/providers/lens/lensProfileApi.js';
import type { Profile } from '#/providers/types/SocialMedia.js';

export async function getProfilesByAddress(address: string, options?: { withSession?: boolean }): Promise<Profile[]> {
    const profiles = await fetchLensAccountsAvailable(
        {
            managedBy: safeEvmAddress(address),
            pageSize: PageSize.Fifty,
            includeOwned: true,
            hiddenFilter: ManagedAccountsVisibility.All,
        },
        undefined,
        options,
    );
    return profiles.items.map((x) => ({
        ...formatLensProfileV3(x.account),
        profileType: x.__typename,
    }));
}
