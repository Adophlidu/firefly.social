import type { ProfilePageSource } from '@dimensiondev/enums';
import { NetworkType, Source } from '@dimensiondev/enums';
import type { WalletProfile, WalletProfiles } from '@dimensiondev/types/firefly';
import { isValidAddressEthereum, isValidAddressSolana } from '@dimensiondev/web3/utils/isValidAddress';
import { isObject } from 'lodash-es';
import type { Address } from 'viem';

import { getAllPlatformProfileFromFirefly } from '#/providers/firefly/endpoint/getAllPlatformProfileFromFirefly.js';

function isEmpty(profiles: WalletProfiles) {
    if (!profiles || !isObject(profiles)) return true;

    return Object.keys(profiles).every((key) => {
        const platformProfiles = profiles[key as keyof WalletProfiles];

        return !platformProfiles || (Array.isArray(platformProfiles) && platformProfiles.length === 0);
    });
}

export async function getAllRelatedProfilesWithDefault(identity: { source: ProfilePageSource; id: string }) {
    // A Lens address (a custom-namespace account, see resolveFireflyLensProfileId) must go out as lensProfileId;
    // a local name is never a valid address.
    const forceHandle = !(identity.source === Source.Lens && isValidAddressEthereum(identity.id));
    const result = await getAllPlatformProfileFromFirefly(identity, false, forceHandle);

    const networkType = isValidAddressEthereum(identity.id)
        ? NetworkType.Ethereum
        : isValidAddressSolana(identity.id)
          ? NetworkType.Solana
          : undefined;

    if ([Source.Wallet, Source.WalletMix].includes(identity.source) && isEmpty(result) && networkType) {
        const defaultProfile: WalletProfile = {
            address: identity.id as Address,
            blockchain: networkType,
            is_connected: false,
            verifiedSources: [],
        };
        return {
            ...result,
            [networkType === NetworkType.Ethereum ? 'walletProfiles' : 'solanaWalletProfiles']: [defaultProfile],
        };
    }

    return result;
}
