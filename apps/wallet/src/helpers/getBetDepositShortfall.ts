import { BigNumber } from 'bignumber.js';

interface BetDepositShortfallParams {
    /** What the order costs, fees included. */
    spendUsd: BigNumber;
    betsBalance: BigNumber;
    /** USDC in the Firefly wallet, which Quick Buy tops up from. */
    walletBalance: BigNumber;
    hasAccount: boolean;
}

/**
 * How much more the user has to deposit to place this order, or null when nothing is missing.
 * Quick Buy needs a predict account to send the wallet's USDC to, so without one that USDC does
 * not count.
 */
export function getBetDepositShortfall({
    spendUsd,
    betsBalance,
    walletBalance,
    hasAccount,
}: BetDepositShortfallParams) {
    if (!spendUsd.isFinite() || spendUsd.lte(0)) return null;
    const spendable = hasAccount ? betsBalance.plus(walletBalance) : betsBalance;
    return spendUsd.gt(spendable) ? spendUsd.minus(spendable) : null;
}
