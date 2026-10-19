import { queryOptions } from '@tanstack/react-query';

import { PERPS_FEE_CONFIG_FALLBACK, resolvePerpsFeeConfig } from '#/helpers/perpsFeeConfig.js';

/**
 * Builder fee and referral code for Hyperliquid orders. Served from the client fallback until the
 * backend endpoint lands (MX-19209); then fetch it here and fall back on failure.
 */
export function perpsFeeConfigQueryOptions() {
    return queryOptions({
        queryKey: ['perps-fee-config'],
        staleTime: Number.POSITIVE_INFINITY,
        async queryFn() {
            return resolvePerpsFeeConfig(PERPS_FEE_CONFIG_FALLBACK);
        },
    });
}
