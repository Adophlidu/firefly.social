import { removeTrailingZeros } from '@dimensiondev/utils/removeTrailingZeros';
import { BigNumber } from 'bignumber.js';

export function getPerpsDepositQuickAmount(
    balance: string,
    rate: number,
    decimals: number,
    gasReserve: string | null,
): string {
    const balanceBn = new BigNumber(balance);
    const amount =
        rate === 1 && gasReserve !== null ? BigNumber.max(0, balanceBn.minus(gasReserve)) : balanceBn.times(rate);
    return removeTrailingZeros(amount.decimalPlaces(decimals, BigNumber.ROUND_DOWN).toFixed());
}

export function getPerpsDepositQuickInputValue(tokenAmount: string, isUsdInput: boolean, tokenPrice?: number): string {
    if (!isUsdInput) return tokenAmount;

    const price = tokenPrice && tokenPrice > 0 ? tokenPrice : 1;
    return new BigNumber(tokenAmount).times(price).decimalPlaces(2, BigNumber.ROUND_DOWN).toFixed(2);
}
