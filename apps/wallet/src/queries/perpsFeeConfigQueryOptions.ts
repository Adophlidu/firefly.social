import { queryOptions } from '@tanstack/react-query';

import { resolvePerpsFeeConfig, withPerpsFeeConfigFallback } from '#/helpers/perpsFeeConfig.js';
import type { PerpsConfig } from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/** The Perps guard waits on this config, so a slow backend must not hold the page. */
const PERPS_CONFIG_TIMEOUT_MS = 5_000;

/**
 * Builder fee and referral code for Hyperliquid orders from `GET /v1/perps/config` (MX-19209). A failed
 * or timed-out request and any field the backend leaves unset use the client fallback.
 */
export function perpsFeeConfigQueryOptions() {
    return queryOptions({
        queryKey: ['perps-fee-config'],
        staleTime: Number.POSITIVE_INFINITY,
        async queryFn() {
            let remote: PerpsConfig | null = null;
            try {
                remote = await getFireflyEndpoint().getPerpsConfig(AbortSignal.timeout(PERPS_CONFIG_TIMEOUT_MS));
            } catch {
                // Fall back below; this config must never fail the query the Perps guard waits on.
            }

            return resolvePerpsFeeConfig(
                withPerpsFeeConfigFallback(
                    remote && {
                        builderAddress: remote.builderCode,
                        builderFee: remote.rate,
                        referralCode: remote.referralCode,
                    },
                ),
            );
        },
    });
}
