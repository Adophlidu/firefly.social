import { type PerpsAddress, perpsQueryKeys } from '@dimensiondev/perps-react';
import type { UserFillsResponse } from '@nktkas/hyperliquid/api/info';

const MAX_CACHED_PERPS_FILLS = 2000;

export function perpsAggregatedFillsQueryKey(address: PerpsAddress) {
    return [...perpsQueryKeys.fills(address), 'aggregate-by-time'] as const;
}

export function mergePerpsFills(
    current: UserFillsResponse | undefined,
    incoming: UserFillsResponse,
): UserFillsResponse {
    const seen = new Set<string>();
    return [...incoming, ...(current ?? [])]
        .filter((fill) => {
            const key = `${fill.tid}:${fill.time}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .slice(0, MAX_CACHED_PERPS_FILLS);
}
