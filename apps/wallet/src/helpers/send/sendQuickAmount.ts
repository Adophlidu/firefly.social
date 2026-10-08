import { BigNumber } from 'bignumber.js';

/**
 * Quick-amount rule of the send form's 25/50/75/Max buttons (FW-8185): partial
 * rates take a share of the spendable balance; Max takes all of it minus the
 * network cost — but only when the sent token IS the gas token (native EVM/SOL),
 * which the caller decides before passing `gasAmount`. A gas estimate that has
 * not resolved yet is ignored; the submit validation re-checks the total.
 */
export function resolveSendQuickAmount({
    rate,
    availableBalance,
    decimals,
    gasAmount,
}: {
    rate: number;
    availableBalance: string | null | undefined;
    decimals: number;
    gasAmount?: string | null;
}): string {
    const balance = BigNumber(availableBalance ?? NaN);
    if (!balance.isFinite() || balance.lte(0)) return '';
    const gas = BigNumber(gasAmount ?? NaN);
    const spendable = rate === 1 && gas.isFinite() ? BigNumber.max(balance.minus(gas), 0) : balance.times(rate);
    return spendable.decimalPlaces(decimals, BigNumber.ROUND_DOWN).toString();
}
