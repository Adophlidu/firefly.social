import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import { cardsTransferAccount } from '#/helpers/transfer/accounts/cards.js';
import { perpsTransferAccount } from '#/helpers/transfer/accounts/perps.js';
import { predictionsTransferAccount } from '#/helpers/transfer/accounts/predictions.js';
import { tokensTransferAccount } from '#/helpers/transfer/accounts/tokens.js';
import type { TransferAccountDescriptor, TransferAmountMode } from '#/helpers/transfer/accounts/types.js';

const DESCRIPTORS = {
    tokens: tokensTransferAccount,
    predictions: predictionsTransferAccount,
    perps: perpsTransferAccount,
    cards: cardsTransferAccount,
} satisfies Record<PortfolioAccount, TransferAccountDescriptor>;

/** Every Transfer account, in picker order. */
export const TRANSFER_ACCOUNT_DESCRIPTORS: readonly TransferAccountDescriptor[] = Object.values(DESCRIPTORS).sort(
    (a, b) => a.order - b.order,
);

export function getTransferAccountDescriptor(account: PortfolioAccount): TransferAccountDescriptor {
    return DESCRIPTORS[account];
}

/**
 * Whether `from → to` is a leg by the accounts' capabilities: a direct leg, a hub leg (Tokens → X
 * deposits, X → Tokens withdraws), or a composite between two accounts that both join composites.
 * Feature flags are not read here; each caller applies the ones it takes.
 */
export function isTransferLeg(from: PortfolioAccount, to: PortfolioAccount): boolean {
    if (from === to) return false;
    const source = DESCRIPTORS[from];
    const destination = DESCRIPTORS[to];
    if (source.directLegs?.[to]) return true;
    if (source.isHub) return destination.canDepositFromEoa;
    if (destination.isHub) return source.canWithdrawToEoa;
    return (
        source.canWithdrawToEoa &&
        destination.canDepositFromEoa &&
        source.joinsCompositeLegs &&
        destination.joinsCompositeLegs
    );
}

/**
 * Whether `from → to` may be a default pair (`resolveTransferPair`): a leg that is not a composite
 * with an account that defaults to the hub.
 */
export function isDefaultTransferLeg(from: PortfolioAccount, to: PortfolioAccount): boolean {
    if (!isTransferLeg(from, to)) return false;
    if (!isCompositeTransferLeg(from, to)) return true;
    return !DESCRIPTORS[from].defaultsToHub && !DESCRIPTORS[to].defaultsToHub;
}

/** The source's one-hop route to `to`, when it has one. */
export function getDirectTransferLeg(from: PortfolioAccount, to: PortfolioAccount | null) {
    return to === null ? undefined : DESCRIPTORS[from].directLegs?.[to];
}

/** Whether a leg runs withdraw → deposit through the EOA: a leg with the hub on neither side and no direct route. */
export function isCompositeTransferLeg(from: PortfolioAccount, to: PortfolioAccount | null): boolean {
    if (to === null || !isTransferLeg(from, to)) return false;
    if (getDirectTransferLeg(from, to)) return false;
    return !DESCRIPTORS[from].isHub && !DESCRIPTORS[to].isHub;
}

/**
 * How the amount of a pair is typed: in the source's mode, except that a leg out of the hub types
 * what the destination takes from it. No destination yet keeps the source's.
 */
export function resolveTransferAmountMode(from: PortfolioAccount, to: PortfolioAccount | null): TransferAmountMode {
    const source = DESCRIPTORS[from];
    if (to === null || !source.isHub) return source.amountMode.asSource;
    return DESCRIPTORS[to].amountMode.asDestinationFromHub;
}
