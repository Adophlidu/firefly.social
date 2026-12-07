import { Source } from '@dimensiondev/enums';
import type { FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { resolveFireflyProfiles } from '#/helpers/resolveFireflyProfiles.js';
import { resolveSpecialProfileIdentity } from '#/helpers/resolveSpecialProfileIdentity.js';
import { resolveRelatedProfiles } from '#/providers/firefly/metadata/getProfilePageData.js';

export async function getWalletProfilePageData(
    addressOrEns: string,
    source: Source.Wallet | Source.WalletMix = Source.Wallet,
): Promise<WalletProfile | null> {
    const identity = resolveSpecialProfileIdentity({ source, id: addressOrEns });
    const relatedProfile = await runInSafeAsync(() => resolveRelatedProfiles(identity));
    if (!relatedProfile) return null;

    const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
    return resolveFireflyProfiles(identity, profiles).walletProfile ?? null;
}
