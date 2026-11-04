/** Minimal structural view of the WalletConnect UniversalProvider this module needs. */
interface WalletConnectNamespaceCarrier {
    namespaces?: Record<string, unknown>;
    on(event: 'connect' | 'session_update', listener: () => void): unknown;
}

/**
 * Multi-chain WalletConnect wallets (e.g. Zerion) can hand back a session whose
 * namespace map lists `solana` before `eip155`. UniversalProvider resolves
 * EIP-1193 requests that carry no chainId — wagmi/viem `signMessage` and the
 * AppKit connector's `wallet_switchEthereumChain` post `provider.request(...)`
 * that way — to the FIRST namespace, then forwards the EVM method over HTTP to
 * WalletConnect's Blockchain-API proxy under `chainId=solana:...`, which
 * rejects it with -32601 "Method not found". The request never reaches the
 * wallet and surfaces as a bogus user rejection. Rebuilding the map with
 * `eip155` first restores the chainId-less fallback for EVM requests; Solana
 * flows are unaffected because they always pass an explicit solana chainId.
 */
function pinEvmNamespaceFirst(provider: WalletConnectNamespaceCarrier) {
    const namespaces = provider.namespaces;
    if (!namespaces?.eip155 || Object.keys(namespaces)[0] === 'eip155') return;
    const { eip155, ...rest } = namespaces;
    provider.namespaces = { eip155, ...rest };
}

/**
 * Pin once for the session restored from storage, then again whenever a fresh
 * approval or a wallet-side namespace update replaces the map.
 */
export function keepEvmNamespaceFirst(provider: WalletConnectNamespaceCarrier) {
    pinEvmNamespaceFirst(provider);
    provider.on('connect', () => pinEvmNamespaceFirst(provider));
    provider.on('session_update', () => pinEvmNamespaceFirst(provider));
}
