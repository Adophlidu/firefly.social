import { Source } from '@dimensiondev/enums';
import type { FireflyProfile, WalletProfile } from '@dimensiondev/types/firefly';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';

import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { isWalletDomainSlug } from '#/helpers/isWalletDomainSlug.js';
import { resolveFireflyProfiles } from '#/helpers/resolveFireflyProfiles.js';
import { resolveSpecialProfileIdentity } from '#/helpers/resolveSpecialProfileIdentity.js';
import { resolveRelatedProfiles, resolveWalletDomainAddress } from '#/providers/firefly/metadata/getProfilePageData.js';

export async function getWalletProfilePageData(
    addressOrEns: string,
    source: Source.Wallet | Source.WalletMix = Source.Wallet,
): Promise<WalletProfile | null> {
    const baseIdentity = resolveSpecialProfileIdentity({ source, id: addressOrEns });
    let resolvedId = baseIdentity.id;
    if (isWalletDomainSlug(baseIdentity.id)) {
        const resolution = await runInSafeAsync(() => resolveWalletDomainAddress(baseIdentity.id));
        if (resolution?.kind !== 'resolved') return null;
        resolvedId = resolution.address;
    }

    const identity = { source, id: resolvedId };
    const relatedProfile = await runInSafeAsync(() => resolveRelatedProfiles(identity));
    if (!relatedProfile) return null;

    const profiles = formatFireflyProfilesFromWalletProfiles(relatedProfile) as FireflyProfile[];
    return resolveFireflyProfiles(identity, profiles).walletProfile ?? null;
}
