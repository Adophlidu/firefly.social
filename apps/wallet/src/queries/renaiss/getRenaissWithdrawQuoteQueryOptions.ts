import { parseUsdToUsdtBaseUnits } from '@dimensiondev/renaiss/parseUsdToUsdtBaseUnits';
import type { RenaissWithdrawPrepareResponse } from '@dimensiondev/renaiss/types';
import { queryOptions } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import {
    resolveRenaissQuoteEstimate,
    resolveRenaissQuoteMinReceive,
} from '#/helpers/cards/resolveRenaissQuoteMinReceive.js';
import { prepareRenaissWithdraw } from '#/providers/renaiss/renaissApi.js';

/** The token a Cards withdraw delivers to the EOA. */
interface WithdrawQuoteDestination {
    chainId: number;
    address: string;
    decimals: number;
    symbol: string;
}

/** What a Cards withdraw through Relay delivers and costs. */
export interface RenaissWithdrawPreview {
    /** The guaranteed minimum (`minReceiveAmount`) in human units of the destination token. */
    receive: { amount: string; symbol: string };
    /** The typed USD less the estimated delivery (`toTokenAmount`), the route's whole spread. */
    feeUsd: number;
}

function toBaseUnits(usd: string): string | null {
    try {
        const units = parseUsdToUsdtBaseUnits(usd);
        return BigInt(units) > 0n ? units : null;
    } catch {
        return null;
    }
}

/**
 * The preview of a Relay withdraw: the minimum received, and as the fee the USD sent less the
 * estimate (a stablecoin destination counts 1:1 with USD). Null without a quote (USDT on the account's
 * chain moves 1:1 for free) or without amounts.
 */
export function resolveRenaissWithdrawPreview(
    response: RenaissWithdrawPrepareResponse,
    { usd, destination }: { usd: string; destination: Pick<WithdrawQuoteDestination, 'decimals' | 'symbol'> },
): RenaissWithdrawPreview | null {
    if (!response.quote) return null;
    const received = resolveRenaissQuoteMinReceive(response.quote, destination.decimals);
    const estimate = resolveRenaissQuoteEstimate(response.quote, destination.decimals) ?? received;
    if (received === null || estimate === null) return null;
    const fee = BigNumber(usd).minus(estimate);
    return {
        receive: { amount: received, symbol: response.quote.toToken?.tokenSymbol ?? destination.symbol },
        feeUsd: fee.isFinite() ? BigNumber.max(fee, 0).toNumber() : 0,
    };
}

/**
 * The fee and receive preview of a Cards withdraw into `destination` for `toAddress`:
 * `wallet/withdraw/prepare`, side-effect free (chain reads and one Relay quote) and never executed.
 * Callers pass a generously debounced amount. It needs the account row and a hosted EOA
 * (2704/2703 otherwise), so it is disabled without `safe`, a recipient, a destination or a USD
 * amount > 0. `safe` is not sent (the JWT names the account); it keys the cache per account.
 */
export function getRenaissWithdrawQuoteQueryOptions({
    safe,
    toAddress,
    destination,
    usd,
}: {
    safe: string | null | undefined;
    toAddress: string | null | undefined;
    destination: WithdrawQuoteDestination | null | undefined;
    /** USD, 2 decimals at most (1:1 USDT). */
    usd: string;
}) {
    // The account's USDT has 18 decimals on every Renaiss chain.
    const baseUnits = toBaseUnits(usd);
    return queryOptions({
        queryKey: [
            ...CARDS_QUERY_KEYS.all,
            'withdraw-quote',
            safe?.toLowerCase() ?? null,
            toAddress?.toLowerCase() ?? null,
            destination?.chainId ?? null,
            destination?.address.toLowerCase() ?? null,
            baseUnits,
        ] as const,
        queryFn: () =>
            prepareRenaissWithdraw({
                amount: baseUnits!,
                toAddress: toAddress!,
                tokenAddress: destination!.address,
                chainId: destination!.chainId,
            }),
        enabled: !!safe && !!toAddress && !!destination && baseUnits !== null,
        select: (response) => resolveRenaissWithdrawPreview(response, { usd, destination: destination! }),
        staleTime: 30_000,
        retry: false,
    });
}
