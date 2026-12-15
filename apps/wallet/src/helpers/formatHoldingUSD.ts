import { formatTokenUSD } from '@dimensiondev/utils/formatTokenUSD';
import { BigNumber } from 'bignumber.js';

const SUB_CENT_USD_THRESHOLD = 0.01;

function toFiniteBigNumber(value: BigNumber.Value | null | undefined): BigNumber | null {
    if (value === null || value === undefined || value === '') return null;
    const parsed = new BigNumber(value);
    return parsed.isFinite() ? parsed : null;
}

/**
 * Formats the USD value of a held asset row (portfolio lists and Send token/network lists).
 * Positive holdings valued below $0.01 — including tokens with a zero or missing unit price —
 * display as `<$0.01`, while zero holdings remain `$0`.
 */
export function formatHoldingUSD(
    usdValue: BigNumber.Value | null | undefined,
    amount: BigNumber.Value | null | undefined,
): string {
    const holdingAmount = toFiniteBigNumber(amount);
    const usd = toFiniteBigNumber(usdValue);

    if (holdingAmount?.gt(0) && (!usd || (usd.gte(0) && usd.lt(SUB_CENT_USD_THRESHOLD)))) {
        return '<$0.01';
    }

    if (!usd) return '$0';
    return formatTokenUSD(usd.toFixed(), { minDisplay: SUB_CENT_USD_THRESHOLD });
}
