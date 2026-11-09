import type { CrossChainQuote } from '#/providers/swap/types.js';

/** An amount the To account receives, in decimal units of its funding token. */
interface TransferReceiveAmount {
    amount: string;
    symbol: string;
}

/**
 * What the To account receives on the current pair: an amount, `loading` while it is quoted, or
 * `null` when there is no estimate (the quote failed), which falls back to the USD value.
 */
export type TransferReceive = TransferReceiveAmount | 'loading' | null;

/**
 * What a Tokens → Predictions/Perps deposit delivers. A direct deposit moves the typed token 1:1. A
 * swap delivers at least the quote's minimum, the only figure that is safe to hold against the
 * destination's floor. A quote is usable only once it matches the typed amount (the form debounces
 * it) and it names the token it delivers: the endpoint assumes 18 decimals without one, which would
 * misread the amount by orders of magnitude.
 */
export function resolveHubReceive({
    amount,
    debouncedAmount,
    directSymbol,
    isSwapRoute,
    isQuoteLoading,
    quote,
}: {
    amount: string;
    debouncedAmount: string;
    /** The token's symbol when the deposit is direct, otherwise `undefined`. */
    directSymbol: string | undefined;
    isSwapRoute: boolean;
    isQuoteLoading: boolean;
    quote: CrossChainQuote | null | undefined;
}): TransferReceive | undefined {
    if (!(Number(amount) > 0)) return undefined;
    if (directSymbol !== undefined) return { amount, symbol: directSymbol };
    if (!isSwapRoute) return undefined;
    if (isQuoteLoading || amount !== debouncedAmount) return 'loading';
    const received = quote?.minReceived ?? quote?.toAmount;
    const symbol = quote?.toToken?.symbol;
    if (!received || !(Number(received) > 0) || !symbol) return null;
    return { amount: received, symbol };
}
