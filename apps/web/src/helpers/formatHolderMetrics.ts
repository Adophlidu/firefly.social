import { formatMarketCap } from '@dimensiondev/utils/formatMarketCap';
import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { BigNumber } from 'bignumber.js';

/** `27000` → `27K` — used for the `Holders (27K)` tab label. */
export function formatHolderCount(count: number): string {
    if (!Number.isFinite(count)) return '--';
    return formatMarketCap(count, 0);
}

/** `246900` → `$246.9K`, `0.532` → `$0.53`, unparsable → `--`. */
export function formatHolderValue(value: string): string {
    const amount = new BigNumber(value);
    if (!amount.isFinite()) return '--';
    if (amount.isGreaterThanOrEqualTo(1)) return formatMarketCap(amount, 1, '$');
    return `$${amount.toFormat(2)}`;
}

/** `"2.50"` → `2.5%`, `"2"` → `2%`, unparsable → `--`. */
export function formatHolderPercentage(percentage: string): string {
    const amount = new BigNumber(percentage);
    if (!amount.isFinite()) return '--';
    return `${removeTrailingZeros(amount.toFormat(2))}%`;
}

/** Same shape as {@link formatHolderPercentage}, for the distribution summary strings. */
export function formatTopHoldingPercentage(percentage: string): string {
    return formatHolderPercentage(percentage);
}
