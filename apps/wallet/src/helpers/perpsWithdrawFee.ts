import { formatUnits } from 'viem';

import type { PerpsWithdrawQuote } from '#/providers/types/Firefly.js';

/**
 * Total execution fee of a Relay perps-withdraw quote in USD, from the top-level
 * `fees` breakdown (Hyperliquid-origin quotes carry no per-step fees): gas +
 * relayer + app, minus the subsidized part the sponsor pays. Returns null when
 * the quote carries no fee fields yet, so the fee row renders "-" instead of a
 * misleading $0.
 */
export function extractPerpsWithdrawFeeUsd(quote: PerpsWithdrawQuote | null | undefined): number | null {
    const fees = quote?.fees;
    if (!fees) return null;
    let sawFeeField = false;
    let total = 0;
    for (const part of [fees.gas, fees.relayer, fees.app]) {
        if (part?.amountUsd === undefined) continue;
        sawFeeField = true;
        const value = Number(part.amountUsd);
        if (Number.isFinite(value)) total += value;
    }

    if (!sawFeeField) return null;

    const subsidized = Number(fees.subsidized?.amountUsd ?? 0);
    if (Number.isFinite(subsidized)) total -= subsidized;
    return Math.max(total, 0);
}

/**
 * What a Relay perps-withdraw quote delivers, in decimal units of the token it names: the minimum
 * after slippage when the quote has one, otherwise its estimate. Null when the quote names no token
 * or no positive amount, so the page shows no estimate instead of a wrong one.
 */
export function extractPerpsWithdrawReceive(
    quote: PerpsWithdrawQuote | null | undefined,
): { amount: string; symbol: string } | null {
    const out = quote?.details?.currencyOut;
    const symbol = out?.currency?.symbol;
    if (!out || !symbol) return null;
    const decimals = out.currency?.decimals;
    const amount =
        out.minimumAmount && /^\d+$/.test(out.minimumAmount) && Number.isInteger(decimals)
            ? formatUnits(BigInt(out.minimumAmount), decimals as number)
            : out.amountFormatted;
    if (!amount || !(Number(amount) > 0)) return null;
    return { amount, symbol };
}
