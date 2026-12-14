import { BigNumber } from 'bignumber.js';

const USD_AMOUNT_PATTERN = /^(\d+(\.\d{0,2})?|\.\d{1,2})$/;

/**
 * A USD amount typed with at most 2 decimals (`'12.34'`) to USDT base units as a decimal integer
 * string (`'12340000000000000000'` for 18 decimals). Never goes through a JS number. Throws a
 * `RangeError` on negatives, more than 2 decimals or anything that is not a plain decimal.
 */
export function parseUsdToUsdtBaseUnits(usd: string, decimals = 18): string {
    const value = usd.trim();
    if (!USD_AMOUNT_PATTERN.test(value)) throw new RangeError(`Invalid USD amount: ${usd}`);
    return new BigNumber(value).shiftedBy(decimals).integerValue(BigNumber.ROUND_DOWN).toFixed(0);
}
