import { parseUsdToUsdtBaseUnits } from '@dimensiondev/renaiss/parseUsdToUsdtBaseUnits';
import { queryOptions } from '@tanstack/react-query';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import {
    type CardsWithdrawQuota,
    isCardsWithdrawLimitError,
    toCardsWithdrawQuota,
} from '#/helpers/cards/cardsWithdrawLimit.js';
import { prepareRenaissWithdraw } from '#/providers/renaiss/renaissApi.js';

/** 1 USDT: the probe only reads the allowance; prepare checks it before anything else and never sends. */
const PROBE_AMOUNT = parseUsdToUsdtBaseUnits('1');

/**
 * Today's withdrawals left on the Cards account. `GET wallet/funding` carries only the daily limit,
 * so this asks `wallet/withdraw/prepare` for a USDT transfer of 1 to the user's own Tokens address:
 * side-effect free, it answers `gasSponsorship` (or 2720 once the allowance is used up) before any
 * balance or Relay work. `null` when the backend says nothing about it or the probe failed for
 * another reason; the page then shows no count and the submit still reports 2720. Kept under
 * `CARDS_QUERY_KEYS.all`, so a finished withdrawal (`notifyCardsWalletChanged`) refreshes it.
 */
export function getCardsWithdrawQuotaQueryOptions(
    safe: string | null | undefined,
    toAddress: string | null | undefined,
) {
    return queryOptions({
        queryKey: [...CARDS_QUERY_KEYS.all, 'withdraw-quota', safe?.toLowerCase() ?? null] as const,
        queryFn: async (): Promise<CardsWithdrawQuota | null> => {
            try {
                const response = await prepareRenaissWithdraw({ amount: PROBE_AMOUNT, toAddress: toAddress! });
                return toCardsWithdrawQuota(response.gasSponsorship);
            } catch (error) {
                if (isCardsWithdrawLimitError(error)) return { remaining: 0, limit: null };
                return null;
            }
        },
        enabled: !!safe && !!toAddress,
        staleTime: 0,
        retry: false,
    });
}
