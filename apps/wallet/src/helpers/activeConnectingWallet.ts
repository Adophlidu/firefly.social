import { PRIVY_CONNECTOR_ID } from '@dimensiondev/constants/static';
import { isSameAddress } from '@dimensiondev/web3/utils/isSameAddress';
import type { Connection } from '@reown/appkit/react';

/** The namespaces Connecting Wallets toggles (mirrors useConnectingWallets). */
export type WalletNamespace = 'eip155' | 'solana';

/** The wallet the user last made active in a namespace (FW-8285). */
export interface ActiveConnectingWallet {
    connectorId: string;
    address: string;
}

// The wallet app's own prefix, not appkit's `@appkit/*` keys: those are shared
// with the host page's appkit instance on this origin, and the Privy
// automator's late connect overwrites the active-connector one anyway.
const STORAGE_KEY_PREFIX = 'firefly-wallet:active-connection';

function storageKey(namespace: WalletNamespace) {
    return `${STORAGE_KEY_PREFIX}:${namespace}`;
}

export function readActiveConnectingWallet(namespace: WalletNamespace): ActiveConnectingWallet | null {
    if (typeof window === 'undefined') return null;

    try {
        const raw = window.localStorage.getItem(storageKey(namespace));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<ActiveConnectingWallet>;
        if (typeof parsed.connectorId !== 'string' || typeof parsed.address !== 'string') return null;

        return { connectorId: parsed.connectorId, address: parsed.address };
    } catch {
        return null;
    }
}

export function writeActiveConnectingWallet(namespace: WalletNamespace, wallet: ActiveConnectingWallet) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(storageKey(namespace), JSON.stringify(wallet));
}

// While a user-initiated switch or connect is landing, the persisted entry
// still names the previous wallet — restore must not "heal" that window and
// clobber the user's switch (seen live: toggling back to the embedded wallet
// bounced straight back to MetaMask, FW-8285).
// A counter, not a flag: overlapping changes (a quick double toggle) must not
// clear the guard while another is still landing.
let connectionChangesInFlight = 0;

export function isUserConnectionChangeInFlight() {
    return connectionChangesInFlight > 0;
}

/** Runs a user-initiated connection change with restore re-assertion suppressed. */
export async function runAsUserConnectionChange<T>(action: () => Promise<T>): Promise<T> {
    connectionChangesInFlight += 1;

    try {
        return await action();
    } finally {
        connectionChangesInFlight -= 1;
    }
}

/**
 * The connected connection matching the persisted choice, or null when the key
 * is stale (the wallet is no longer connected).
 */
export function pickConnectionToRestore(
    persisted: ActiveConnectingWallet,
    connections: Connection[],
): Connection | null {
    return (
        connections.find(
            (connection) =>
                connection.connectorId === persisted.connectorId &&
                connection.accounts.some((account) => isSameAddress(account.address, persisted.address)),
        ) ?? null
    );
}

/**
 * Whether the embedded wallet's account is the active one — the automator's
 * clobber signature. Restore may then re-assert the persisted external wallet;
 * any other active wallet (appkit's own modal connect, an account switch) is a
 * deliberate move and must be respected.
 */
export function isEmbeddedWalletActive(activeAddress: string | undefined, connections: Connection[]): boolean {
    if (!activeAddress) return false;

    const embeddedAccounts = connections.find((c) => c.connectorId === PRIVY_CONNECTOR_ID)?.accounts ?? [];
    return embeddedAccounts.some((account) => isSameAddress(account.address, activeAddress));
}
