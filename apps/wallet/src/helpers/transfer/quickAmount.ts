import { BigNumber } from 'bignumber.js';

/**
 * Quick-amount rule of the Transfer page's percentage buttons (FW-8185): Max
 * spends the whole balance minus the execution fee, the partial rates a plain
 * share of it. An unresolved fee (`null`, quote still loading) is ignored — Max
 * then spends the full balance and the submit validation re-checks against the
 * fresh quote.
 */
export function resolveTransferQuickUsdAmount({
    rate,
    availableUsd,
    feeUsd,
}: {
    rate: number;
    availableUsd: number | null | undefined;
    feeUsd: number | null | undefined;
}): string {
    const available = BigNumber(availableUsd ?? NaN);
    if (!available.isFinite() || available.lte(0)) return '';
    if (rate === 1 && feeUsd !== null && feeUsd !== undefined && Number.isFinite(feeUsd)) {
        return BigNumber.max(available.minus(feeUsd), 0).decimalPlaces(2, BigNumber.ROUND_DOWN).toString();
    }
    return available.times(rate).decimalPlaces(2, BigNumber.ROUND_DOWN).toString();
}

/**
 * Token-unit sibling of {@link resolveTransferQuickUsdAmount} for the tokens
 * account's token-amount input: the percentage buttons size in token units
 * (balance shares), while Max still deducts the fee in USD before converting
 * back. A missing price (or unresolved balance) yields no amount — the input
 * stays empty rather than guessing a size.
 */
export function resolveTransferQuickTokenAmount({
    rate,
    balance,
    price,
    decimals,
    feeUsd,
}: {
    rate: number;
    balance: number | string | null | undefined;
    price: number | null | undefined;
    decimals: number;
    feeUsd: number | null | undefined;
}): string {
    const balanceBn = BigNumber(balance ?? NaN);
    const priceBn = BigNumber(price ?? NaN);
    if (!balanceBn.isFinite() || balanceBn.lte(0) || !priceBn.isFinite() || priceBn.lte(0)) return '';
    const spendableUsd =
        rate === 1 && feeUsd !== null && feeUsd !== undefined && Number.isFinite(feeUsd)
            ? BigNumber.max(balanceBn.times(priceBn).minus(feeUsd), 0)
            : balanceBn.times(rate).times(priceBn);
    return spendableUsd.div(priceBn).decimalPlaces(decimals, BigNumber.ROUND_DOWN).toString();
}
