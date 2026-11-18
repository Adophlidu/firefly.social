import { ARBITRUM_USDC_TRANSFER_TOKEN } from '#/helpers/transfer/accounts/perps.js';
import { DIRECT_PREDICTIONS_PERPS_MIN_USD, type TransferAccountDescriptor } from '#/helpers/transfer/accounts/types.js';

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
    // A Polymarket withdraw lands as Perps USDC on Hypercore, the user's Perps account.
    directLegs: { perps: { minUsd: DIRECT_PREDICTIONS_PERPS_MIN_USD } },
};
