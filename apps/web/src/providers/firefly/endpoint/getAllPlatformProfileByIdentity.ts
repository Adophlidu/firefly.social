import type { FireflyIdentity, FireflyProfile } from '@dimensiondev/types/firefly';

import { formatFireflyProfilesFromWalletProfiles } from '#/helpers/formatFireflyProfilesFromWalletProfiles.js';
import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/endpoint/getAllPlatformProfileFromFirefly.js';
import type { FireflyFetcher } from '#/providers/firefly/FireflyFetcher.js';

export async function getAllPlatformProfileByIdentity(
    identity: FireflyIdentity,
    isAuthRequired: boolean,
    forceHandle = false,
    fetcher?: FireflyFetcher,
): Promise<FireflyProfile[]> {
    const profiles = await getAllPlatformProfileFromFirefly(identity, isAuthRequired, forceHandle, fetcher);
    return formatFireflyProfilesFromWalletProfiles(profiles) as FireflyProfile[];
}
