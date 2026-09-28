import { BigNumber } from 'bignumber.js';

/**
 * FW-8181 wallet USD display rules:
 * - >= $0.01: 2 decimals with thousands separators ("$1,234.56")
 * - [$0.0001, $0.01): 4 decimals, so dust never renders as "$0"
 * - < $0.0001: "$0"
 * Values are truncated (never rounded up).
 */
export function formatPortfolioUSD(amount: BigNumber.Value): string {
    const bn = BigNumber(amount ?? 0);
    if (!bn.isFinite() || bn.lte(0)) return '$0';
    if (bn.lt(0.0001)) return '$0';
    if (bn.lt(0.01)) return '$' + bn.decimalPlaces(4, BigNumber.ROUND_DOWN).toFormat(4);
    return '$' + bn.decimalPlaces(2, BigNumber.ROUND_DOWN).toFormat(2);
}

/**
 * Compact form for sub-account cards: above $10k renders "$12.5k" (trailing ".0"
 * trimmed), above $1m "$1.2M" and above $10m whole millions; otherwise falls
 * back to the full format.
 */
export function formatPortfolioUSDCompact(amount: BigNumber.Value): string {
    const bn = BigNumber(amount ?? 0);
    if (!bn.isFinite() || bn.lte(0)) return '$0';
    if (bn.gte(1_000_000)) {
        const decimals = bn.gte(10_000_000) ? 0 : 1;
        const millions = bn.div(1_000_000).decimalPlaces(decimals, BigNumber.ROUND_DOWN);
        return '$' + millions.toFormat(decimals) + 'M';
    }
    if (bn.gte(10_000)) {
        const thousands = bn.div(1_000).decimalPlaces(1, BigNumber.ROUND_DOWN);
        const formatted = thousands.toFormat(1);
        return '$' + (formatted.endsWith('.0') ? formatted.slice(0, -2) : formatted) + 'k';
    }
    return formatPortfolioUSD(bn);
}
