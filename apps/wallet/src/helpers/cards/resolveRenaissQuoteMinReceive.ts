import type { RenaissRelayQuote } from '@dimensiondev/renaiss/types';
import { formatUnits } from 'viem';

/** The account's USDT has 18 decimals on BSC: the fallback of a quote into it without `toToken.decimal`. */
const RENAISS_USDT_DECIMALS = 18;

/** The quote's `toToken.decimal`, which the backend sends as a string (`formatUnits` throws on one). */
function resolveQuoteDecimals(quote: RenaissRelayQuote, fallbackDecimals: number) {
    const decimals = Number(quote.toToken?.decimal ?? fallbackDecimals);
    return Number.isInteger(decimals) && decimals >= 0 ? decimals : fallbackDecimals;
}

function toHumanUnits(units: string | undefined, decimals: number): string | null {
    if (!units || !/^\d+$/.test(units)) return null;
    return formatUnits(BigInt(units), decimals);
}

/**
 * The least a Relay route of a Renaiss deposit or withdraw delivers, in human units of the
 * destination token: `minReceiveAmount` (after slippage), else the estimate `toTokenAmount`. Null
 * when the quote carries neither.
 */
export function resolveRenaissQuoteMinReceive(
    quote: RenaissRelayQuote,
    fallbackDecimals = RENAISS_USDT_DECIMALS,
): string | null {
    return toHumanUnits(quote.minReceiveAmount || quote.toTokenAmount, resolveQuoteDecimals(quote, fallbackDecimals));
}

/** The estimated delivery (`toTokenAmount`) of a Relay route in human units; null without one. */
export function resolveRenaissQuoteEstimate(
    quote: RenaissRelayQuote,
    fallbackDecimals = RENAISS_USDT_DECIMALS,
): string | null {
    return toHumanUnits(quote.toTokenAmount, resolveQuoteDecimals(quote, fallbackDecimals));
}
