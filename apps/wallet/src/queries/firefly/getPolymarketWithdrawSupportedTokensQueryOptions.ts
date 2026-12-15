import { queryOptions } from '@tanstack/react-query';

import { excludeNonWalletWithdrawTokens, normalizeWithdrawTokenGroups } from '#/helpers/polymarketWithdrawTokens.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

const WITHDRAW_SUPPORTED_TOKENS_STALE_TIME = 1000 * 60 * 30;

export function getPolymarketWithdrawSupportedTokensQueryOptions() {
    return queryOptions({
        queryKey: ['polymarket-withdraw-supported-tokens'],
        async queryFn() {
            return excludeNonWalletWithdrawTokens(await getFireflyEndpoint().getPolymarketWithdrawSupportedTokens());
        },
        staleTime: WITHDRAW_SUPPORTED_TOKENS_STALE_TIME,
    });
}

export function getPolymarketWithdrawSupportedTokenGroupsQueryOptions() {
    return queryOptions({
        queryKey: ['polymarket-withdraw-supported-token-groups'],
        async queryFn() {
            return normalizeWithdrawTokenGroups(await getFireflyEndpoint().getPolymarketWithdrawSupportedTokenGroups());
        },
        staleTime: WITHDRAW_SUPPORTED_TOKENS_STALE_TIME,
    });
}
