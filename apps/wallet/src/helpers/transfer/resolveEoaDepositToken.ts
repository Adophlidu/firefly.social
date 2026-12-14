import { arbUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { getTransferAccountDescriptor } from '#/helpers/transfer/accounts/registry.js';
import type { TransferPair } from '#/helpers/transfer/routeMatrix.js';
import type { SwapToken } from '#/providers/swap/types.js';

/**
 * The EOA token a deposit into Predictions or Perps spends: the Tokens pick on a leg out of the hub;
 * otherwise Arbitrum USDC, the `eoaFundingToken` every composite into them bridges over.
 */
export function resolveEoaDepositToken({ from }: TransferPair, fromToken: SwapToken | null): SwapToken | undefined {
    return (getTransferAccountDescriptor(from).isHub ? fromToken : arbUsdcTokenFallback) ?? undefined;
}
