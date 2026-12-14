import type { RenaissNetwork, RenaissWalletFunding } from '@dimensiondev/renaiss/types';
import { BigNumber } from 'bignumber.js';

/** The token a Cards ↔ Tokens transfer moves: USDT on the Renaiss chain (FW-8222 A2). */
export interface CardsTransferToken {
    chainId: number;
    address: string;
    symbol: string;
}

/** BSC USDT, the mainnet Renaiss token; used until a Safe exists to ask `wallet/funding`. */
export const RENAISS_MAINNET_USDT: CardsTransferToken = {
    chainId: 56,
    address: '0x55d398326f99059fF775485246999027B3197955',
    symbol: 'USDT',
};

/**
 * The token of the Cards legs: the Safe's `funding.token` on `funding.chainId` once the account
 * exists; before that (Tokens → Cards creates the account) mainnet falls back to BSC USDT and
 * testnet has none, as its chain is not one of the wallet's chains (FW-8222 Q8).
 */
export function resolveCardsTransferToken({
    funding,
    network,
}: {
    funding: Pick<RenaissWalletFunding, 'chainId' | 'token'> | null | undefined;
    network: RenaissNetwork;
}): CardsTransferToken | null {
    if (funding) return { chainId: funding.chainId, address: funding.token.address, symbol: funding.token.symbol };
    return network === 'mainnet' ? RENAISS_MAINNET_USDT : null;
}

/**
 * A Cards leg's spendable USD for the 2-decimal amount input: the balance cut down to whole cents,
 * so Max never asks for more than the exact base-unit balance. Unknown → null.
 */
export function toSpendableCardsUsd(value: BigNumber.Value | null | undefined): number | null {
    if (value === null || value === undefined) return null;
    const amount = BigNumber(value);
    if (!amount.isFinite()) return null;
    return BigNumber.max(amount, 0).decimalPlaces(2, BigNumber.ROUND_DOWN).toNumber();
}
