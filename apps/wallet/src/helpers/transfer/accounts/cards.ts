import { isCardsEnabled } from '#/helpers/cards/isCardsEnabled.js';
import type { TransferAccountDescriptor } from '#/helpers/transfer/accounts/types.js';
import { RENAISS_MAINNET_USDT } from '#/helpers/transfer/cardsTransfer.js';

/**
 * Renaiss Cards (FW-8222), $1 in or out (Q6). Cards → Tokens moves the Renaiss USDT as a USD amount
 * (the backend takes a 2-decimal USDT amount) and the backend pays the withdraw gas. Tokens → Cards
 * spends any EVM token of the Tokens account in its own units: `deposit/prepare` swaps or bridges it
 * into the account's USDT through Relay (D-tokens-to-cards-token); the default pick prefers BSC, so BSC
 * USDT when held. Cards ↔ Predictions/Perps run as two legs through Tokens (D-cards-composites): the
 * source withdraws the destination's funding token to the EOA, the destination deposits it.
 */
export const cardsTransferAccount: TransferAccountDescriptor = {
    id: 'cards',
    order: 3,
    // Second, so a full tie keeps the pre-Cards default pair.
    defaultRank: 1,
    isEnabled: () => isCardsEnabled(),
    canWithdrawToEoa: true,
    canDepositFromEoa: true,
    joinsCompositeLegs: true,
    // The Cards page and the wallets home still default to Cards ↔ Tokens.
    defaultsToHub: true,
    minUsd: { asSource: 1, asDestination: 1 },
    amountMode: { asSource: 'usd', asDestinationFromHub: 'token' },
    // BSC USDT (18 decimals): what Perps/Predictions withdraw into for a composite into Cards, so leg B
    // is a plain transfer into the hosted EOA.
    eoaFundingToken: { ...RENAISS_MAINNET_USDT, decimals: 18 },
    preferredSourceChainId: RENAISS_MAINNET_USDT.chainId,
    evmSourceOnly: true,
    feeKind: 'free',
};
