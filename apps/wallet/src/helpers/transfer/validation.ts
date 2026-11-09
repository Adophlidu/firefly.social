/** CTA state of the unified Transfer page, most severe first. */
export type TransferValidation =
    | 'destination-required'
    | 'amount-required'
    | 'route-unavailable'
    | 'below-minimum'
    | 'insufficient-balance'
    | null;

/**
 * Pure validation for the Transfer submit button. `availableUsd` is the From
 * account's spendable value in USD (missing → treat as 0, which shows
 * "Insufficient Balance" rather than letting a transfer fire blind).
 * `receivedAmount` is what the destination receives in its funding token, when that is known: the
 * minimum is the destination's floor, so it is held against that rather than against `amount`, whose
 * market-price conversion puts exactly 5 USDC under a $5 floor whenever USDC trades below $1.
 */
export function resolveTransferValidation({
    hasDestination,
    amount,
    receivedAmount,
    minUsd,
    availableUsd,
    routeUnavailable = false,
}: {
    hasDestination: boolean;
    amount: string;
    receivedAmount?: string;
    minUsd: number;
    availableUsd: number | string | null | undefined;
    routeUnavailable?: boolean;
}): TransferValidation {
    if (!hasDestination) return 'destination-required';
    const value = Number(amount);
    if (!amount || !Number.isFinite(value) || value <= 0) return 'amount-required';
    if (routeUnavailable) return 'route-unavailable';
    if (Number(receivedAmount ?? value) < minUsd) return 'below-minimum';
    const available = Number(availableUsd ?? 0);
    if (!(Number.isFinite(available) && available > 0) || value > available) return 'insufficient-balance';
    return null;
}
