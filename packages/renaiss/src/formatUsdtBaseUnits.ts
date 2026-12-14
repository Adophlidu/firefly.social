import type BigNumber from 'bignumber.js';

import { formatUsd, toBigNumberOrNull } from '#/formatUsdCents.js';

const USDT_DECIMALS = 18;

/** 18-decimal USDT base units to dollars; `null` when the input is not a number. */
export function usdtBaseUnitsToUsd(value: BigNumber.Value | null | undefined): BigNumber | null {
    return toBigNumberOrNull(value)?.shiftedBy(-USDT_DECIMALS) ?? null;
}

/** Formats 18-decimal USDT base units: `"28000000000000000000"` → `"$28"`, `null` → `"$--"`. */
export function formatUsdtBaseUnits(value: BigNumber.Value | null | undefined): string {
    return formatUsd(usdtBaseUnitsToUsd(value));
}
