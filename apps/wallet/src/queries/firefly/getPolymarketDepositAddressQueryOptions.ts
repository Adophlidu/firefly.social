import { FireflyApiError } from '@dimensiondev/utils/error';
import { queryOptions } from '@tanstack/react-query';

import { ErrorCode } from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export function getPolymarketDepositAddressQueryOptions() {
    return queryOptions({
        queryKey: ['polymarket-deposit-address'],
        async queryFn() {
            const endpoint = getFireflyEndpoint();
            try {
                return await endpoint.getPolymarketDepositAddress();
            } catch (error) {
                // A missing Polymarket account is healable: create it and read again (FW-8270).
                if (!(error instanceof FireflyApiError) || error.code !== ErrorCode.PolymarketAccountNotFound) {
                    throw error;
                }
                await endpoint.createPolymarketAccount();
                return endpoint.getPolymarketDepositAddress();
            }
        },
        staleTime: 1000 * 60 * 5,
        // Surface the Retry UI fast: the default 3 retries (~7 s of backoff) would
        // re-run the whole self-heal (another createPolymarketAccount) each attempt.
        retry: 1,
    });
}
