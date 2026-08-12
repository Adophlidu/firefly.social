import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { BigNumber } from 'bignumber.js';

export function formatPortfolioUSDCe(amount: BigNumber.Value): string {
    const bn = BigNumber(amount ?? 0);
    if (!bn.isFinite() || bn.lte(0)) return '$0';
    if (bn.lt(0.01)) return '<$0.01';
    return '$' + removeTrailingZeros(bn.decimalPlaces(2, BigNumber.ROUND_DOWN).toFormat(2), { minFractionDigits: 2 });
}
