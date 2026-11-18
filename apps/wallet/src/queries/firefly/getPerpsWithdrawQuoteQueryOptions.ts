import { queryOptions } from '@tanstack/react-query';

import { parsePerpsUsdcAmount } from '#/helpers/perpsUsdcAmount.js';
import type { PerpsWithdrawDestination, PerpsWithdrawQuote } from '#/providers/types/Firefly.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';

/** Validated inputs of a perps withdraw quote; null keeps the query disabled. */
export interface PerpsWithdrawQuoteInput {
    /** Human-readable USDC amount (e.g. "12.5"). */
    amount: string;
    /** Relay destination chain id (EVM chain id, or 101 for Solana). */
    destinationChainId: number;
    /** Destination token address; the zero address means the native asset. */
    destinationCurrency: string;
    /** `polymarket` quotes a withdraw into the user's Predictions wallet. */
    destination?: PerpsWithdrawDestination;
    slippage?: string;
}

export function getPerpsWithdrawQuoteQueryOptions(input: PerpsWithdrawQuoteInput | null) {
    const rawAmount = input ? parsePerpsUsdcAmount(input.amount) : null;
    return queryOptions({
        queryKey: [
            'perps-withdraw-quote',
            input?.destinationChainId,
            input?.destinationCurrency,
            input?.destination,
            rawAmount,
            input?.slippage,
        ],
        enabled: Boolean(input && rawAmount),
        staleTime: 30_000,
        async queryFn(): Promise<PerpsWithdrawQuote> {
            return getFireflyEndpoint().perpsWithdrawQuote({
                destinationChainId: String(input!.destinationChainId),
                destinationCurrency: input!.destinationCurrency,
                amount: rawAmount!,
                ...(input!.destination ? { destination: input!.destination } : {}),
                slippage: input!.slippage,
                // Hyperliquid origin is implied by the endpoint; spelling it out keeps
                // the request self-describing if the backend default ever changes.
                originChainId: '1337',
            });
        },
    });
}
