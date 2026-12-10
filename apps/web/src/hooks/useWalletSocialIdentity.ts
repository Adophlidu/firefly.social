import { Source } from '@dimensiondev/enums';
import { useQuery } from '@tanstack/react-query';

import { getWalletProfileByAddress } from '#/batches/getWalletProfileByAddress.js';
import { STALE_TIMES } from '#/constants/query.js';
import { extractFallbackInfo } from '#/helpers/extractFallbackInfo.js';

interface Options {
    /** Defaults to true; lists pass false until the row is on screen. */
    enabled?: boolean;
    /** Defaults to five minutes; lists of strangers can keep a linked profile much longer. */
    staleTime?: number;
    /**
     * How long an unused result stays cached; defaults to react-query's five minutes. A list whose
     * rows unmount as they scroll out passes its `staleTime` too, or the result is dropped first.
     */
    gcTime?: number;
}

/**
 * The name, avatar and source of the profile linked to a plain wallet address, in the order the
 * prediction profile pages use: Firefly account, X, Lens, Farcaster, Bluesky, then the wallet's ENS.
 * Lookups made in the same tick share one `/v2/wallet/profileinfo/list` request.
 */
export function useWalletSocialIdentity(
    address: string,
    { enabled = true, staleTime = STALE_TIMES.MINUTE_5, gcTime }: Options = {},
) {
    return useQuery({
        enabled: enabled && !!address,
        queryKey: ['wallet-social-identity', address.toLowerCase()],
        staleTime,
        // Left out when not given, so the client's default applies.
        ...(gcTime === undefined ? {} : { gcTime }),
        queryFn: async () => {
            const profile = await getWalletProfileByAddress(address);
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
