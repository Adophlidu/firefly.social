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

/** Accounts pickable for one side, given the other side (null = nothing picked) and the perps feature flag. */
export function transferCandidates(other: PortfolioAccount | null, perpsEnabled: boolean): PortfolioAccount[] {
    return TRANSFER_ACCOUNTS.filter(
        (account) =>
            account !== other && (perpsEnabled || account !== 'perps') && (other === null || canPair(account, other)),
    );
}

/** All six legs are valid; same-account, unknown and disabled (feature flag off) accounts are rejected. */
export function isValidTransferPair(
    from: PortfolioAccount | null | undefined,
    to: PortfolioAccount | null | undefined,
) {
    return isEnabledTransferAccount(from) && isEnabledTransferAccount(to) && from !== to && canPair(from, to);
}

/** Both sides must be picked before the direction can flip. */
export function swapTransferPair(pair: { from: PortfolioAccount; to: PortfolioAccount }): TransferPair {
    return { from: pair.to, to: pair.from };
}

/** localStorage key of a pair's remembered token. */
export function transferPairStorageKey({ from, to }: { from: PortfolioAccount; to: PortfolioAccount }) {
    return `firefly-transfer-token:${from}:${to}`;
}
