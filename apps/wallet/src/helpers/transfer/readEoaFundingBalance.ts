import type { TransferTokenRef } from '#/helpers/transfer/accounts/types.js';
import { readTokenBalance } from '#/helpers/transfer/clampAmountToDelivered.js';

/**
 * A composite destination's baseline: what the Tokens account holds of the account's funding token
 * before leg A runs, so leg B spends only what leg A delivered (FW-8277).
 */
export async function readEoaFundingBalance(
    walletAddress: string | null | undefined,
    token: TransferTokenRef,
): Promise<bigint> {
    if (!walletAddress) throw new Error('Wallet not ready');
    return readTokenBalance({ walletAddress, tokenAddress: token.address, chainId: token.chainId });
}
