import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';
import {
    getTransferAccountDescriptor,
    isTransferLeg,
    TRANSFER_ACCOUNT_DESCRIPTORS,
} from '#/helpers/transfer/accounts/registry.js';

/** A directed leg between two sub-accounts (FW-8185 route matrix). */
export interface TransferPair {
    from: PortfolioAccount;
    /** null until the user picks a destination; changing From resets it. */
    to: PortfolioAccount | null;
}

/** The accounts in picker order. */
const TRANSFER_ACCOUNTS: readonly PortfolioAccount[] = TRANSFER_ACCOUNT_DESCRIPTORS.map(({ id }) => id);

/** Type guard of the sub-accounts (search params arrive as strings). */
export function isTransferAccount(account: unknown): account is PortfolioAccount {
    return TRANSFER_ACCOUNTS.includes(account as PortfolioAccount);
}

/** A known account whose feature flag is on: what a `/transfer` search param may name. */
export function isEnabledTransferAccount(account: unknown): account is PortfolioAccount {
    return isTransferAccount(account) && getTransferAccountDescriptor(account).isEnabled();
}

/** Whether two accounts may form a leg in either direction. */
function canPair(a: PortfolioAccount, b: PortfolioAccount) {
    return isTransferLeg(a, b) || isTransferLeg(b, a);
}

/**
 * Accounts pickable for one side, given the other side (null = nothing picked) and the perps
 * feature flag; the other accounts' flags are read from their descriptors. Only accounts that pair
 * with the other side are offered.
 */
export function transferCandidates(other: PortfolioAccount | null, perpsEnabled: boolean): PortfolioAccount[] {
    return TRANSFER_ACCOUNTS.filter(
        (account) =>
            account !== other &&
            (account === 'perps' ? perpsEnabled : getTransferAccountDescriptor(account).isEnabled()) &&
            (other === null || canPair(account, other)),
    );
}

/**
 * Accounts pickable on either side of a Transfer anchored on `anchor`: the accounts that pair with
 * it, then the anchor itself. Picking the anchor on one side moves the other side to a peer.
 */
export function anchoredTransferCandidates(
    anchor: PortfolioAccount,
    perpsEnabled: boolean,
    cardsEnabled: boolean,
): PortfolioAccount[] {
    const enabled = (account: PortfolioAccount) =>
        (perpsEnabled || account !== 'perps') && (cardsEnabled || account !== 'cards');
    if (!enabled(anchor)) return [];
    return [
        ...TRANSFER_ACCOUNTS.filter((account) => account !== anchor && canPair(account, anchor) && enabled(account)),
        anchor,
    ];
}

/**
 * The pair after the user picks `picked` for `side` of a Transfer anchored on `anchor`: a non-anchor
 * pick puts the anchor on the other side; an anchor pick keeps the other side when it pairs with the
 * anchor, takes the side's previous account when the anchor was over there (a direction swap), and
 * falls back to the first peer (Tokens) otherwise.
 */
export function resolveAnchoredPair(
    anchor: PortfolioAccount,
    side: 'from' | 'to',
    picked: PortfolioAccount,
    current: TransferPair,
): { from: PortfolioAccount; to: PortfolioAccount } {
    const toPair = (sideAccount: PortfolioAccount, otherAccount: PortfolioAccount) =>
        side === 'from' ? { from: sideAccount, to: otherAccount } : { from: otherAccount, to: sideAccount };
    if (picked !== anchor) return toPair(picked, anchor);

    const previous = side === 'from' ? current.from : current.to;
    const other = side === 'from' ? current.to : current.from;
    if (other !== null && other !== anchor && canPair(other, anchor)) return toPair(anchor, other);
    if (other === anchor && previous !== null && previous !== anchor && canPair(previous, anchor)) {
        return toPair(anchor, previous);
    }
    // The first peer in account order: Tokens for every anchor but Tokens itself.
    const fallback = TRANSFER_ACCOUNTS.find((account) => account !== anchor && canPair(account, anchor));
    return toPair(anchor, fallback ?? 'tokens');
}

/**
 * The FW-8185 six legs plus the Cards legs (FW-8222: Cards ↔ Tokens, and Cards ↔ Predictions/Perps
 * through Tokens); same-account, unknown and disabled (feature flag off) pairs are rejected.
 */
export function isValidTransferPair(
    from: PortfolioAccount | null | undefined,
    to: PortfolioAccount | null | undefined,
) {
    return isEnabledTransferAccount(from) && isEnabledTransferAccount(to) && from !== to && canPair(from, to);
}

/** localStorage key of a pair's remembered token. */
export function transferPairStorageKey({ from, to }: { from: PortfolioAccount; to: PortfolioAccount }) {
    return `firefly-transfer-token:${from}:${to}`;
}
