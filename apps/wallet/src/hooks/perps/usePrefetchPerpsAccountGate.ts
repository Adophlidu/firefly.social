import {
    perpsAccountQueryOptions,
    type PerpsAddress,
    perpsMaxBuilderFeeQueryOptions,
    perpsSpotAccountQueryOptions,
    perpsUserAbstractionQueryOptions,
    usePerpsClient,
} from '@dimensiondev/perps-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { SILENT_PREFETCH_META } from '#/configs/queryClient.js';
import { PERPS_FEE_CONFIG_FALLBACK } from '#/helpers/perpsFeeConfig.js';
import { perpsFeeConfigQueryOptions } from '#/queries/perpsFeeConfigQueryOptions.js';

/**
 * Warms every query `PerpsAccountModeGuard` waits on, so opening Perps renders from cache.
 *
 * The builder approval needs the builder address from the fee config. Rather than wait for the config
 * request, ask for the fallback builder right away: the backend normally returns the same one, and a
 * different builder just triggers its own request once the config arrives.
 */
export function usePrefetchPerpsAccountGate(address: string | null | undefined) {
    const client = usePerpsClient();
    const queryClient = useQueryClient();
    const { data: feeConfig } = useQuery(perpsFeeConfigQueryOptions());
    const builderAddress = feeConfig?.builder?.address ?? PERPS_FEE_CONFIG_FALLBACK.builderAddress;

    useEffect(() => {
        if (!address) return;
        const user = address as PerpsAddress;
        void queryClient.prefetchQuery({
            ...perpsUserAbstractionQueryOptions(client, user),
            meta: SILENT_PREFETCH_META,
        });
        void queryClient.prefetchQuery({ ...perpsAccountQueryOptions(client, user), meta: SILENT_PREFETCH_META });
        void queryClient.prefetchQuery({ ...perpsSpotAccountQueryOptions(client, user), meta: SILENT_PREFETCH_META });
    }, [address, client, queryClient]);

    useEffect(() => {
        if (!address) return;
        void queryClient.prefetchQuery({
            ...perpsMaxBuilderFeeQueryOptions(client, address as PerpsAddress, builderAddress as PerpsAddress),
            meta: SILENT_PREFETCH_META,
        });
    }, [address, builderAddress, client, queryClient]);
}
