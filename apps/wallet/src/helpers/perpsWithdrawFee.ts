import type { PerpsWithdrawQuote } from '#/providers/types/Firefly.js';

/**
 * Total execution fee of a Relay perps-withdraw quote in USD: the sum of every
 * step's `fees[].amountInUsd`. Returns null when the quote carries no fee fields
 * yet, so the fee row renders "-" instead of a misleading $0.
 */
export function extractPerpsWithdrawFeeUsd(quote: PerpsWithdrawQuote | null | undefined): number | null {
    if (!quote?.steps?.length) return null;
    let sawFeeField = false;
    let total = 0;
    for (const step of quote.steps) {
        for (const fee of step.fees ?? []) {
            if (fee.amountInUsd === undefined) continue;
            sawFeeField = true;
            const value = Number(fee.amountInUsd);
            if (Number.isFinite(value)) total += value;
        }
    }
    return sawFeeField ? total : null;
}
