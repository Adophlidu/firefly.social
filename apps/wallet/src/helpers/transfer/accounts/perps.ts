import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';

import { ARBITRUM_CHAIN_ID, ARBITRUM_USDC_ADDRESS, ARBITRUM_USDC_DECIMALS } from '#/constants/hyperliquid.js';
import type { TransferAccountDescriptor, TransferTokenRef } from '#/helpers/transfer/accounts/types.js';

/** Arbitrum USDC: what the Perps withdraw delivers and the Predictions ↔ Perps composites bridge over. */
export const ARBITRUM_USDC_TRANSFER_TOKEN: TransferTokenRef = {
    chainId: ARBITRUM_CHAIN_ID,
    address: ARBITRUM_USDC_ADDRESS,
    symbol: 'USDC',
    decimals: ARBITRUM_USDC_DECIMALS,
};

/** Hyperliquid perps (FW-8185): $1 in or out, withdraws quoted per amount. */
export const perpsTransferAccount: TransferAccountDescriptor = {
    id: 'perps',
    order: 2,
    defaultRank: 2,
    isEnabled: () => envs.external.NEXT_PUBLIC_PERPS_FEATURES === STATUS.Enabled,
    canWithdrawToEoa: true,
    canDepositFromEoa: true,
    joinsCompositeLegs: true,
    minUsd: 1,
    amountMode: { asSource: 'usd', asDestinationFromHub: 'token' },
    eoaFundingToken: ARBITRUM_USDC_TRANSFER_TOKEN,
    preferredSourceChainId: ARBITRUM_CHAIN_ID,
    feeKind: 'quote',
};
