/** Minimal structural view of the WalletConnect UniversalProvider these fixups need. */
export interface WalletConnectSessionProvider {
    namespaces?: Record<string, unknown>;
    session?: WalletConnectSession | null;
    on(event: 'connect' | 'session_update', listener: () => void): unknown;
}

export interface WalletConnectSession {
    topic?: string;
    namespaces?: Record<string, { accounts?: string[] } | undefined>;
}

/** The wagmi connector appkit registers for WalletConnect (not appkit's own "WALLET_CONNECT" id). */
export const walletConnectWagmiConnectorId = 'walletConnect';

/** The chain bookkeeping the wagmi WalletConnect connector keeps in wagmi storage. */
export interface WagmiWalletConnectConnector {
    id: string;
    setRequestedChainsIds?: (chains: number[]) => Promise<void>;
}

/**
 * ChainController stores adapters under a narrow structural type that omits
 * the adapter contract's methods; every real adapter implements syncConnections.
 */
export interface SyncConnectionsAdapter {
    syncConnections: (params: { connectToFirstConnector: boolean; caipNetwork?: unknown }) => void | Promise<void>;
}

export function isSyncConnectionsAdapter(adapter: unknown): adapter is SyncConnectionsAdapter {
    return (
        typeof adapter === 'object' &&
        adapter !== null &&
        typeof (adapter as Partial<SyncConnectionsAdapter>).syncConnections === 'function'
    );
}

/**
 * Multi-chain WalletConnect wallets (e.g. Zerion) can hand back a session whose
 * namespace map lists `solana` before `eip155`. UniversalProvider resolves
 * EIP-1193 requests that carry no chainId — wagmi/viem `signMessage` and the
 * AppKit connector's `wallet_switchEthereumChain` post `provider.request(...)`
 * that way — to the FIRST namespace, then forwards the EVM method over HTTP to
 * WalletConnect's Blockchain-API proxy under `chainId=solana:...`, which
 * rejects it with -32601 "Method not found". Rebuilding the map with `eip155`
 * first restores the chainId-less fallback for EVM requests; Solana flows are
 * unaffected because they always pass an explicit solana chainId. The same fix
 * apps/web keeps in configs/walletConnectEvmNamespace.ts.
 */
function pinEvmNamespaceFirst(provider: WalletConnectSessionProvider) {
    const namespaces = provider.namespaces;
    if (!namespaces?.eip155 || Object.keys(namespaces)[0] === 'eip155') return;
    const { eip155, ...rest } = namespaces;
    provider.namespaces = { eip155, ...rest };
}

/**
 * Pin once for the session restored from storage, then again whenever a fresh
 * approval or a wallet-side namespace update replaces the map.
 */
export function keepEvmNamespaceFirst(provider: WalletConnectSessionProvider) {
    pinEvmNamespaceFirst(provider);
    provider.on('connect', () => pinEvmNamespaceFirst(provider));
    provider.on('session_update', () => pinEvmNamespaceFirst(provider));
}

const frozenConnectors = new WeakMap<object, Promise<void>>();

/**
 * Keep the wagmi WalletConnect connector's `requestedChains` bookkeeping
 * covering every wagmi chain. After a successful pairing the connector stores
 * appkit's offered networks — mainnets only, while wagmi's config also lists
 * testnets for the embedded wallet — so its staleness check would flag every
 * later connect/reconnect/isAuthorized and DISCARD the live session (it
 * disconnects, then starts a new pairing nobody completes). Freezing the list
 * at "all wagmi chains requested" is the connector's `isNewChainsStale: false`
 * mode, which appkit's adapter does not expose. Resolves once the rewrite is
 * stored, so callers can safely run connect paths that consult it.
 */
export function freezeRequestedChains(connector: WagmiWalletConnectConnector, chainIds: number[]): Promise<void> {
    const inFlight = frozenConnectors.get(connector);
    if (inFlight) return inFlight;
    if (typeof connector.setRequestedChainsIds !== 'function') return Promise.resolve();
    const done = connector
        .setRequestedChainsIds(chainIds)
        .catch(() => undefined)
        .then(() => {
            connector.setRequestedChainsIds = () => Promise.resolve();
        });
    frozenConnectors.set(connector, done);
    return done;
}

/**
 * Whether the session carries EVM accounts that wagmi does not know as a
 * connection yet — i.e. the pairing was driven by another namespace (or its
 * wagmi connect died with a redirecting page) and only the caller can
 * register the EVM side.
 */
export function needsEvmRegistration(
    session: WalletConnectSession | null | undefined,
    wagmiConnectionConnectorIds: readonly string[],
): boolean {
    if (!session?.namespaces?.eip155?.accounts?.length) return false;
    return !wagmiConnectionConnectorIds.includes(walletConnectWagmiConnectorId);
}
