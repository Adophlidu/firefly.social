import { ARBITRUM_USDC_TRANSFER_TOKEN } from '#/helpers/transfer/accounts/perps.js';
import type { TransferAccountDescriptor } from '#/helpers/transfer/accounts/types.js';

/** Polymarket (FW-8185): $3 in or out, withdraws previewed per amount. */
export const predictionsTransferAccount: TransferAccountDescriptor = {
    id: 'predictions',
    order: 1,
    defaultRank: 1,
    isEnabled: () => true,
    canWithdrawToEoa: true,
    canDepositFromEoa: true,
    joinsCompositeLegs: true,
    minUsd: { asSource: 3, asDestination: 3 },
    amountMode: { asSource: 'usd', asDestinationFromHub: 'token' },
    // Perps → Predictions deposits the Arbitrum USDC the Perps withdraw delivered.
    eoaFundingToken: ARBITRUM_USDC_TRANSFER_TOKEN,
    feeKind: 'quote',
};
