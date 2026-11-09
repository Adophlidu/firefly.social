import { polygon } from 'viem/chains';

import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { P_USDC_POLYGON_ADDRESS } from '#/constants/ethereum.js';
import { HYPERLIQUID_CHAIN_ID, hyperliquidUsdcTokenFallback } from '#/constants/hyperliquid.js';
import { resolveTransferFreeGasCheck } from '#/helpers/transfer/freeGasCheck.js';
import { FreeGasTxType } from '#/providers/types/FreeGas.js';

/** pUSD (Polymarket USD) ships 6 decimals, like the USDC it wraps. */
const P_USD_DECIMALS = 6;

export interface TransferSwapRoute {
    toTokenAddress: string;
    toChainId: number;
    toDecimals: number;
    /** The `freeGasTxType` the fund hook submits the router tx with. */
    freeGasTxType: FreeGasTxType;
    /** Whose address the bridged token lands on before the destination leg takes over. */
    recipient: 'polymarket-proxy' | 'self';
}

/**
 * The swap a Tokens → `to` transfer runs when the token is not the direct-deposit one (i.e.
 * `resolveTransferFreeGasCheck` returns null): `useAddFunds` bridges to pUSD on Polygon and
 * `useDepositToHyperliquid` straight to USDC on Hyperliquid. The form quotes this route to show its
 * execution fee and what it delivers, and the minimum is checked against the latter, so it must be
 * the route the fund hook executes.
 */
export function resolveTransferSwapRoute(
    to: PortfolioAccount | null,
    chainId: number | undefined,
    tokenAddress: string | undefined,
): TransferSwapRoute | null {
    if (to === null || chainId === undefined || tokenAddress === undefined) return null;
    if (resolveTransferFreeGasCheck(to, chainId, tokenAddress) !== null) return null;
    if (to === 'predictions') {
        return {
            toTokenAddress: P_USDC_POLYGON_ADDRESS,
            toChainId: polygon.id,
            toDecimals: P_USD_DECIMALS,
            freeGasTxType: FreeGasTxType.PolymarketDeposit,
            recipient: 'polymarket-proxy',
        };
    }
    if (to === 'perps') {
        return {
            toTokenAddress: hyperliquidUsdcTokenFallback.address,
            toChainId: HYPERLIQUID_CHAIN_ID,
            toDecimals: hyperliquidUsdcTokenFallback.decimals,
            freeGasTxType: FreeGasTxType.TokenTransfer,
            recipient: 'self',
        };
    }
    return null;
}
