import type { PortfolioAccount } from '#/components/FireflyWallet/accountActions.js';

/** A directed leg between two sub-accounts (FW-8185 route matrix). */
export interface TransferPair {
    from: PortfolioAccount;
    /** null until the user picks a destination; changing From resets it. */
    to: PortfolioAccount | null;
}

const TRANSFER_ACCOUNTS = ['tokens', 'predictions', 'perps'] as const satisfies readonly PortfolioAccount[];

/** Type guard of the three sub-accounts (search params arrive as strings). */
export function isTransferAccount(account: unknown): account is PortfolioAccount {
    return TRANSFER_ACCOUNTS.includes(account as (typeof TRANSFER_ACCOUNTS)[number]);
}

/** Accounts pickable for one side, given the other side (null = nothing picked) and the perps feature flag. */
export function transferCandidates(other: PortfolioAccount | null, perpsEnabled: boolean): PortfolioAccount[] {
    return TRANSFER_ACCOUNTS.filter((account) => account !== other && (perpsEnabled || account !== 'perps'));
}

/** All six legs are valid; only same-account and unknown accounts are rejected. */
export function isValidTransferPair(
    from: PortfolioAccount | null | undefined,
    to: PortfolioAccount | null | undefined,
) {
    return (
        TRANSFER_ACCOUNTS.includes(from as (typeof TRANSFER_ACCOUNTS)[number]) &&
        TRANSFER_ACCOUNTS.includes(to as (typeof TRANSFER_ACCOUNTS)[number]) &&
        from !== to
    );
}

/** Both sides must be picked before the direction can flip. */
export function swapTransferPair(pair: { from: PortfolioAccount; to: PortfolioAccount }): TransferPair {
    return { from: pair.to, to: pair.from };
}

/** localStorage key of a pair's remembered token. */
export function transferPairStorageKey({ from, to }: { from: PortfolioAccount; to: PortfolioAccount }) {
    return `firefly-transfer-token:${from}:${to}`;
}
