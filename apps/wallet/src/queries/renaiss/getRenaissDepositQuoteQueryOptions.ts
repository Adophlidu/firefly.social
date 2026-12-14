import type { RenaissDepositPrepareResponse } from '@dimensiondev/renaiss/types';
import { queryOptions } from '@tanstack/react-query';
import { BigNumber } from 'bignumber.js';
import { parseUnits } from 'viem';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import {
    resolveRenaissQuoteEstimate,
    resolveRenaissQuoteMinReceive,
} from '#/helpers/cards/resolveRenaissQuoteMinReceive.js';
import { prepareRenaissDeposit } from '#/providers/renaiss/renaissApi.js';

/** What a Cards deposit delivers into the hosted EOA, in human units of the account's token. */
export interface RenaissDepositReceive {
    amount: string;
    symbol: string;
}

/** The preview of a Cards deposit: what arrives, and what a Relay route costs. */
export interface RenaissDepositPreview {
    receive: RenaissDepositReceive | null;
    /** The USD sent less the estimated delivery; null off a Relay route or without a price. */
    feeUsd: number | null;
}

interface DepositQuoteToken {
    chainId: number;
    address: string;
    decimals: number;
    symbol: string;
    /** USD per token, for the fee of a Relay route. */
    price?: number;
}

function toBaseUnits(amount: string, decimals: number): bigint | null {
    try {
        const value = parseUnits(amount, decimals);
        return value > 0n ? value : null;
    } catch {
        return null;
    }
}

/**
 * The receive preview of a `deposit/prepare` response. A Relay route shows `minReceiveAmount`, the
 * amount the hosted EOA gets at worst after slippage (falling back to the estimate `toTokenAmount`), so the
 * preview never promises more than arrives. A plain transfer of the Renaiss USDT moves the typed
 * amount 1:1. Anything else (a Solana route, a quote without amounts) has no preview.
 */
export function resolveRenaissDepositReceive(
    response: RenaissDepositPrepareResponse,
    { amount, token }: { amount: string; token: Pick<DepositQuoteToken, 'symbol'> },
): RenaissDepositReceive | null {
    if (response.method === 'erc20_transfer') return { amount, symbol: token.symbol };
    if (response.method !== 'relay' || !response.quote) return null;

    const received = resolveRenaissQuoteMinReceive(response.quote);
    if (received === null) return null;
    return { amount: received, symbol: response.quote.toToken?.tokenSymbol ?? 'USDT' };
}

/**
 * The cost of a Relay route: the typed amount's USD value less the estimated delivery, the route's
 * whole spread (the account's USDT counts 1:1 with USD, as in `resolveRenaissWithdrawPreview`). Null
 * for a plain transfer, which keeps the free-gas answer, and without a price or an estimate.
 */
export function resolveRenaissDepositFeeUsd(
    response: RenaissDepositPrepareResponse,
    { amount, price }: { amount: string; price: number | undefined },
): number | null {
    if (response.method !== 'relay' || !response.quote || !price) return null;
    const estimate = resolveRenaissQuoteEstimate(response.quote) ?? resolveRenaissQuoteMinReceive(response.quote);
    if (estimate === null) return null;
    const fee = BigNumber(amount).times(price).minus(estimate);
    return fee.isFinite() ? BigNumber.max(fee, 0).toNumber() : null;
}

/**
 * The preview of a Tokens → Cards deposit: `wallet/deposit/prepare` for the typed amount of
 * `token`, used only for its quote and never broadcast. The route is side-effect free but costs chain
 * reads and a Relay quote, so callers pass a generously debounced amount. It needs the account row
 * and a hosted EOA (2704/2703 otherwise), so it is disabled without `safe`, a token or an
 * amount > 0. `safe` is not sent (the JWT names the account); it keys the cache per account.
 */
export function getRenaissDepositQuoteQueryOptions({
    safe,
    fromAddress,
    token,
    amount,
}: {
    safe: string | null | undefined;
    fromAddress: string | null | undefined;
    token: DepositQuoteToken | null | undefined;
    /** In units of `token`. */
    amount: string;
}) {
    const baseUnits = token ? toBaseUnits(amount, token.decimals) : null;
    return queryOptions({
        queryKey: [
            ...CARDS_QUERY_KEYS.all,
            'deposit-quote',
            safe?.toLowerCase() ?? null,
            fromAddress?.toLowerCase() ?? null,
            token?.chainId ?? null,
            token?.address.toLowerCase() ?? null,
            baseUnits?.toString() ?? null,
        ] as const,
        queryFn: () =>
            prepareRenaissDeposit({
                amount: baseUnits!.toString(),
                fromAddress: fromAddress!,
                tokenAddress: token!.address,
                chainId: token!.chainId,
            }),
        enabled: !!safe && !!fromAddress && !!token && baseUnits !== null,
        select: (response): RenaissDepositPreview => ({
            receive: resolveRenaissDepositReceive(response, { amount, token: token! }),
            feeUsd: resolveRenaissDepositFeeUsd(response, { amount, price: token?.price }),
        }),
        staleTime: 30_000,
        retry: false,
    });
}
