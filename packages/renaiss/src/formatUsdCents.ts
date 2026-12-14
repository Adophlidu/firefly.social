import { BigNumber } from 'bignumber.js';

/** Shown while an amount is loading or unknown. */
export const USD_PLACEHOLDER = '$--';

/** Parses a decimal amount; `null` for missing or non-numeric input (e.g. `'NO-ASK-PRICE'`). */
export function toBigNumberOrNull(value: BigNumber.Value | null | undefined): BigNumber | null {
    if (value === null || value === undefined || value === '') return null;
    const amount = new BigNumber(value);
    return amount.isFinite() ? amount : null;
}

/** US cents (`"3100"`) to dollars (`31`); `null` when the input is not a number. */
export function centsToUsd(cents: BigNumber.Value | null | undefined): BigNumber | null {
    return toBigNumberOrNull(cents)?.shiftedBy(-2) ?? null;
}

/** `$1,234.5`: at most 2 decimals, trailing zeros trimmed, thousands separators. */
export function formatUsd(dollars: BigNumber.Value | null | undefined): string {
    const amount = toBigNumberOrNull(dollars);
    if (!amount) return USD_PLACEHOLDER;
    const rounded = amount.decimalPlaces(2, BigNumber.ROUND_HALF_UP);
    const formatted = rounded.abs().toFormat({ groupSeparator: ',', groupSize: 3, decimalSeparator: '.' });
    return `${rounded.isNegative() ? '-' : ''}$${formatted}`;
}

/**
 * Whole dollars for a tight slot: `"157648"` → `"$1,576"`, cut down so a prize is never overstated.
 * Under $1 the cents stay (`"85"` → `"$0.85"`), as a whole dollar would read `$0`.
 */
export function formatUsdCentsWhole(cents: BigNumber.Value | null | undefined): string {
    const amount = centsToUsd(cents);
    if (!amount || amount.abs().isLessThan(1)) return formatUsd(amount);
    return formatUsd(amount.decimalPlaces(0, BigNumber.ROUND_DOWN));
}

/** Formats a cents string: `"3100"` → `"$31"`, `"6385"` → `"$63.85"`, `null` → `"$--"`. */
export function formatUsdCents(cents: BigNumber.Value | null | undefined): string {
    return formatUsd(centsToUsd(cents));
}
