import type { WalletProfile } from '@dimensiondev/types/firefly';
import { skipToken, useQuery } from '@tanstack/react-query';

import { STALE_TIMES } from '#/constants/query.js';
import { getAddressSecurity } from '#/providers/goplus/getAddressSecurity.js';

export function useWalletSecurity(address: string | undefined) {
    return useQuery({
        queryKey: ['wallet', 'security', address?.toLowerCase()],
        staleTime: STALE_TIMES.MINUTE_5,
        queryFn: address ? () => getAddressSecurity(address) : skipToken,
    });
}

/**
 * Two separate signals, rendered differently on the wallet profile:
 * - `isHacked`: Firefly marks the wallet itself as compromised (`is_hack`), i.e. the owner is a victim.
 * - `riskSecurity`: GoPlus reports risk items for the address (stealing attack, phishing, sanctioned, ...),
 *   i.e. the address is dangerous to interact with. Only queried when the wallet isn't already marked hacked.
 * Either one hides tips.
 */
export function useWalletRisk(profile: WalletProfile | null | undefined) {
    const isHacked = !!profile?.hacked;
    const { data: security } = useWalletSecurity(isHacked ? undefined : profile?.address);
    const isRisky = !isHacked && (!!security?.risk_item_quantity || !!security?.warn_item_quantity);
    return {
        isHacked,
        isRisky,
        riskSecurity: isRisky ? security : undefined,
    };
}
