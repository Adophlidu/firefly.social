import { Source } from '@dimensiondev/enums';

import { resolveFireflyProfiles } from '#/helpers/resolveFireflyProfiles.js';
import { getAllPlatformProfileByIdentity } from '#/providers/firefly/endpoint/getAllPlatformProfileByIdentity.js';
import type { FireflyFetcher } from '#/providers/firefly/FireflyFetcher.js';

export async function getWalletProfileByAddressOrEns(
    addressOrEns: string,
    isAuthRequired: boolean,
    fetcher?: FireflyFetcher,
) {
    const identity = { id: addressOrEns, source: Source.Wallet } as const;
    const profiles = await getAllPlatformProfileByIdentity(identity, isAuthRequired, false, fetcher);
    const { walletProfile } = resolveFireflyProfiles(identity, profiles);
    return walletProfile;
}
