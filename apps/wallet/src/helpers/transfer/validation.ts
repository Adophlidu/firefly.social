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
 */
export function resolveTransferValidation({
    hasDestination,
    amount,
    minUsd,
    availableUsd,
    routeUnavailable = false,
}: {
    hasDestination: boolean;
    amount: string;
    minUsd: number;
    availableUsd: number | string | null | undefined;
    routeUnavailable?: boolean;
}): TransferValidation {
    if (!hasDestination) return 'destination-required';
    const value = Number(amount);
    if (!amount || !Number.isFinite(value) || value <= 0) return 'amount-required';
    if (routeUnavailable) return 'route-unavailable';
    if (value < minUsd) return 'below-minimum';
    const available = Number(availableUsd ?? 0);
    if (!(Number.isFinite(available) && available > 0) || value > available) return 'insufficient-balance';
    return null;
}
