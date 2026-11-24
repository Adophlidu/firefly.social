import { Source } from '@dimensiondev/enums';
import { isValidAddressEthereum } from '@dimensiondev/web3/utils/isValidAddress';
import { useQuery } from '@tanstack/react-query';

import { queryMutedProfile } from '#/batches/queryMutedProfiles.js';

export function useIsWalletMuted(address: string, enabled = true) {
    const lowerAddress = address.toLowerCase();

    return useQuery({
        enabled,
        queryKey: ['address-is-muted', lowerAddress],
        // Feeds mount one of these per wallet row and remount them while scrolling.
        staleTime: 600_000,
        // Batched with the other mute lookups instead of one muteRelation request per row.
        queryFn: async () =>
            (await queryMutedProfile(Source.Wallet, isValidAddressEthereum(address) ? lowerAddress : address)) ?? false,
    });
}
