import { BigNumber } from 'bignumber.js';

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
 * `reserveUsd` is what the From account pays on top of the amount (see `resolveTransferQuickUsdAmount`),
 * so the amount plus it must fit the balance.
 * `spend` restates that balance check in the units the amount is typed in, for a token-unit input:
 * converting the amount, the reserve and the balance to USD one by one lets float error put Max a
 * hair above the balance.
 */
export function resolveTransferValidation({
    hasDestination,
    amount,
    receivedAmount,
    minUsd,
    availableUsd,
    reserveUsd = 0,
    spend,
    routeUnavailable = false,
}: {
    hasDestination: boolean;
    amount: string;
    receivedAmount?: string;
    minUsd: number;
    availableUsd: number | string | null | undefined;
    reserveUsd?: number;
    spend?: { amount: string; available: number | string; reserve: number | string };
    routeUnavailable?: boolean;
}): TransferValidation {
    if (!hasDestination) return 'destination-required';
    const value = Number(amount);
    if (!amount || !Number.isFinite(value) || value <= 0) return 'amount-required';
    if (routeUnavailable) return 'route-unavailable';
    if (Number(receivedAmount ?? value) < minUsd) return 'below-minimum';
    const balance = spend ?? { amount, available: availableUsd ?? 0, reserve: reserveUsd };
    const available = BigNumber(balance.available);
    // BigNumber: 6.95 + 1 must not read as above a 7.95 balance through float error.
    if (!(available.isFinite() && available.gt(0)) || BigNumber(balance.amount).plus(balance.reserve).gt(available)) {
        return 'insufficient-balance';
    }
    return null;
}
