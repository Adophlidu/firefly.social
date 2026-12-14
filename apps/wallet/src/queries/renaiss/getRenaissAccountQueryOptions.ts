import { toRenaissAccountOrNull } from '@dimensiondev/renaiss/renaissAccountStage';
import { FireflyApiError } from '@dimensiondev/utils/error';
import { queryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS, RENAISS_NO_ACCOUNT_CODES } from '#/constants/cards.js';
import { getRenaissAccount } from '#/providers/renaiss/renaissApi.js';

/**
 * The signed-in user's Renaiss account; `null` while it has no hosted EOA yet. `GET account` answers code
 * 0 with `ready: false` and null fields for an account that was never created; the legacy codes
 * 2699/2704 map to `null` too. The wallet hosts one Firefly session at a time (like
 * `getPolymarketAccountQueryOptions`), so the key carries no profile.
 */
export function getRenaissAccountQueryOptions() {
    return queryOptions({
        queryKey: CARDS_QUERY_KEYS.account('session'),
        async queryFn({ signal }) {
            try {
                return toRenaissAccountOrNull(await getRenaissAccount(signal));
            } catch (error) {
                if (error instanceof FireflyApiError && error.code && RENAISS_NO_ACCOUNT_CODES.has(error.code)) {
                    return null;
                }
                throw error;
            }
        },
        staleTime: 5 * 60 * 1_000,
        retry: false,
    });
}
