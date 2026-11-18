import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';

import {
    ARBITRUM_CHAIN_ID,
    ARBITRUM_USDC_ADDRESS,
    ARBITRUM_USDC_DECIMALS,
    hyperliquidUsdcTokenFallback,
    MIN_HYPERLIQUID_DEPOSIT_USDC,
    PERPS_USDC_DECIMALS,
} from '#/constants/hyperliquid.js';
import {
    DIRECT_PREDICTIONS_PERPS_MIN_USD,
    type TransferAccountDescriptor,
    type TransferTokenRef,
} from '#/helpers/transfer/accounts/types.js';

/** Arbitrum USDC: what the Perps withdraw delivers and the Predictions ↔ Perps composites bridge over. */
export const ARBITRUM_USDC_TRANSFER_TOKEN: TransferTokenRef = {
    chainId: ARBITRUM_CHAIN_ID,
    address: ARBITRUM_USDC_ADDRESS,
    symbol: 'USDC',
    decimals: ARBITRUM_USDC_DECIMALS,
};

/**
 * Perps USDC on Hypercore as a Polymarket withdraw target: the direct Predictions → Perps leg. The
 * withdraw whitelist hides it, so the Predictions side names it itself.
 */
export const PERPS_USDC_WITHDRAW_TARGET = {
    id: hyperliquidUsdcTokenFallback.address,
    chainId: hyperliquidUsdcTokenFallback.chainId,
    symbol: hyperliquidUsdcTokenFallback.symbol,
    name: hyperliquidUsdcTokenFallback.name,
    logoUrl: hyperliquidUsdcTokenFallback.logoURI,
    decimals: PERPS_USDC_DECIMALS,
};

/** Hyperliquid perps (FW-8185): $1 out, $5 in (the Hyperliquid deposit minimum), withdraws quoted per amount. */
export const perpsTransferAccount: TransferAccountDescriptor = {
    id: 'perps',
    order: 2,
    defaultRank: 2,
    isEnabled: () => envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled,
    canWithdrawToEoa: true,
    canDepositFromEoa: true,
    joinsCompositeLegs: true,
    minUsd: { asSource: 1, asDestination: MIN_HYPERLIQUID_DEPOSIT_USDC },
    amountMode: { asSource: 'usd', asDestinationFromHub: 'token' },
    eoaFundingToken: ARBITRUM_USDC_TRANSFER_TOKEN,
    preferredSourceChainId: ARBITRUM_CHAIN_ID,
    feeKind: 'quote',
    // A Relay withdraw lands as Polygon pUSD in the Predictions wallet the backend looks up.
    directLegs: { predictions: { minUsd: DIRECT_PREDICTIONS_PERPS_MIN_USD } },
};
