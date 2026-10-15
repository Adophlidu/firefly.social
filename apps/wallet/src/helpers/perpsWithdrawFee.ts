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
