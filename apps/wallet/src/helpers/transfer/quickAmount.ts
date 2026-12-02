import { BigNumber } from 'bignumber.js';

/**
 * Quick-amount rule of the Transfer page's percentage buttons (FW-8185): Max
 * spends the balance minus what the From account pays on top of the amount
 * (`reserveUsd`: the Hyperliquid transfer gas of a perps withdraw, the native gas
 * of a native-token swap), the partial rates a plain share of it, never above Max.
 * Fees taken out of what arrives (Relay relayer, Polymarket withdraw, swap platform
 * fee) are not reserved: the amount already covers them.
 */
export function resolveTransferQuickUsdAmount({
    rate,
    availableUsd,
    reserveUsd,
}: {
    rate: number;
    availableUsd: number | null | undefined;
    reserveUsd: number;
}): string {
    const available = BigNumber(availableUsd ?? NaN);
    if (!available.isFinite() || available.lte(0)) return '';
    const spendable = BigNumber.max(available.minus(reserveUsd), 0);
    return BigNumber.min(available.times(rate), spendable).decimalPlaces(2, BigNumber.ROUND_DOWN).toString();
}

/**
 * Token-unit sibling of {@link resolveTransferQuickUsdAmount} for the tokens
 * account's token-amount input: the percentage buttons size in token units
 * (balance shares), and Max keeps back the reserve given in those same units, so
 * the amount plus the reserve never exceeds the balance. A missing price (or
 * unresolved balance) yields no amount — the input stays empty rather than
 * guessing a size.
 */
export function resolveTransferQuickTokenAmount({
    rate,
    balance,
    price,
    decimals,
    reserve,
}: {
    rate: number;
    balance: number | string | null | undefined;
    price: number | null | undefined;
    decimals: number;
    reserve: number | string;
}): string {
    const balanceBn = BigNumber(balance ?? NaN);
    const priceBn = BigNumber(price ?? NaN);
    if (!balanceBn.isFinite() || balanceBn.lte(0) || !priceBn.isFinite() || priceBn.lte(0)) return '';
    const spendable = BigNumber.max(balanceBn.minus(reserve), 0);
    return BigNumber.min(balanceBn.times(rate), spendable).decimalPlaces(decimals, BigNumber.ROUND_DOWN).toString();
}
