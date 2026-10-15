import type { TransferAccountDescriptor } from '#/helpers/transfer/accounts/types.js';

/** The hub: the embedded wallet itself, so it neither withdraws to nor deposits from the EOA. */
export const tokensTransferAccount: TransferAccountDescriptor = {
    id: 'tokens',
    order: 0,
    defaultRank: 0,
    isEnabled: () => true,
    isHub: true,
    canWithdrawToEoa: false,
    canDepositFromEoa: false,
    joinsCompositeLegs: false,
    minUsd: { asSource: 0, asDestination: 0 },
    amountMode: { asSource: 'token', asDestinationFromHub: 'token' },
    feeKind: 'none',
};
