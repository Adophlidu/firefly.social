import { queryOptions } from '@tanstack/react-query';

import { excludeNonWalletWithdrawTokens } from '#/helpers/polymarketWithdrawTokens.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

export function getPolymarketWithdrawSupportedTokensQueryOptions() {
    return queryOptions({
        queryKey: ['polymarket-withdraw-supported-tokens'],
        async queryFn() {
            return excludeNonWalletWithdrawTokens(await getFireflyEndpoint().getPolymarketWithdrawSupportedTokens());
        },
        staleTime: 1000 * 60 * 30,
    });
}
