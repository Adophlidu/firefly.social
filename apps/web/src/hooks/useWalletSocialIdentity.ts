import { Source } from '@dimensiondev/enums';
import { pickWalletProfileByAddress } from '@dimensiondev/web3/resolvers/pickWalletProfileByAddress';
import { useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { extractFallbackInfo } from '#/helpers/extractFallbackInfo.js';
import { getWalletProfileInfoList } from '#/providers/firefly/prediction/getWalletProfileInfoList.js';

/**
 * The name, avatar and source of the profile linked to a plain wallet address, in the order the
 * prediction profile pages use: Firefly account, X, Lens, Farcaster, Bluesky, then the wallet's ENS.
 */
export function useWalletSocialIdentity(address: string) {
    return useQuery({
        queryKey: ['wallet-social-identity', address.toLowerCase()],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: async () => {
            const response = await getWalletProfileInfoList(address);
            const profile = pickWalletProfileByAddress(response?.data?.walletAddress, address);
            if (!profile) return null;
            return extractFallbackInfo(profile, [
                Source.Firefly,
                Source.Twitter,
                Source.Lens,
                Source.Farcaster,
                Source.Bsky,
                Source.Wallet,
            ]);
        },
    });
}
