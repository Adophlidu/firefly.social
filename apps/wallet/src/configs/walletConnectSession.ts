import { ChainController, ConnectionControllerUtil as CoreConnectionControllerUtil } from '@reown/appkit-controllers';
import { getConnections, reconnect, watchConnectors } from '@wagmi/core';

import { config, wagmiNetworks } from '#/configs/wagmiClient.js';
import {
    freezeRequestedChains,
    isSyncConnectionsAdapter,
    keepEvmNamespaceFirst,
    needsEvmRegistration,
    type WalletConnectSessionProvider,
    walletConnectWagmiConnectorId,
} from '#/helpers/walletConnectSession.js';

// Number()-coerced like the connector's own bookkeeping: AppKitNetwork ids are
// string | number, wagmi EVM chain ids are numeric.
const allWagmiChainIds = wagmiNetworks.map((network) => Number(network.id));

let restoredTopic: string | undefined;

/**
 * Keep a WalletConnect session usable and visible for multi-chain wallets
 * (e.g. Zerion): pin `eip155` first in the provider's namespace map, freeze the
 * wagmi connector's chain bookkeeping so it cannot discard the session as
 * stale, register the session's EVM accounts with wagmi when no other path
 * did, and re-register the session's rows after a reload.
 */
export function settleWalletConnectSession(provider: WalletConnectSessionProvider) {
    keepEvmNamespaceFirst(provider);
    const sync = () => void syncSession(provider);
    sync();
    provider.on('connect', sync);
    provider.on('session_update', sync);
    // The wagmi WalletConnect connector is created during appkit's adapter
    // init, which can still be pending when the provider becomes available.
    watchConnectors(config, {
        onChange: (connectors) => {
            if (connectors.some((connector) => connector.id === walletConnectWagmiConnectorId)) {
                sync();
            }
        },
    });
}

async function syncSession(provider: WalletConnectSessionProvider) {
    const connector = config.connectors.find((item) => item.id === walletConnectWagmiConnectorId);
    if (connector) {
        // reconnect gates on isAuthorized, which would discard a "stale" session:
        // the freeze must be stored before any wagmi connect path runs.
        await freezeRequestedChains(connector, allWagmiChainIds);
    }
    await restoreSessionRows(provider);
    if (!connector) return;
    const wagmiConnectionIds = getConnections(config).map((connection) => connection.connector.id);
    if (!needsEvmRegistration(provider.session, wagmiConnectionIds)) return;
    // appkit's own hook only reconnects when EVM is not the active namespace,
    // so a pairing driven by the Solana side (or one whose wagmi connect died
    // with a redirecting page) would never show up as an EVM connection.
    // Best effort: on failure the session itself stays intact.
    await reconnect(config, { connectors: [connector] }).catch(() => undefined);
}

/**
 * Re-register a restored session's solana row once per session. AppKit's boot
 * restore (initialize → syncExistingConnection → syncAdapterConnections) can
 * stall before the sync steps on a cold iframe boot — WalletConnect restores
 * the session from storage, yet Connecting Wallets shows no row for it until
 * the adapter re-reads the session. Re-running the solana adapter's public
 * syncConnections re-adds its row; the EVM row is registered by syncSession.
 */
async function restoreSessionRows(provider: WalletConnectSessionProvider) {
    const session = provider.session;
    const topic = session?.topic;
    if (!topic || topic === restoredTopic) return;
    const adapter = ChainController.state.chains.get('solana');
    // The adapter registers with ChainController during appkit init — a later
    // sync (watchConnectors / session events) retries until it exists.
    if (!isSyncConnectionsAdapter(adapter)) return;
    restoredTopic = topic;
    // A fallback only: when appkit's own boot restore already listed the row,
    // re-running the adapter would needlessly re-fire every other connected
    // connector's accountChanged (e.g. a directly connected Phantom).
    const hasSolanaAccounts = !!session?.namespaces?.solana?.accounts?.length;
    // Connector ids differ per registry ("walletConnect" in wagmi,
    // "WALLET_CONNECT" in appkit) — compare case-insensitively.
    const alreadyListed = CoreConnectionControllerUtil.getConnectionsData('solana').connections.some(
        (connection) => connection.connectorId.toLowerCase() === walletConnectWagmiConnectorId.toLowerCase(),
    );
    if (!hasSolanaAccounts || alreadyListed) return;

    try {
        await adapter.syncConnections({
            connectToFirstConnector: !ChainController.getAccountData('solana')?.caipAddress,
            caipNetwork: ChainController.getNetworkData('solana')?.caipNetwork,
        });
    } catch {
        // Best effort: the stored rows stay stale only until the next sync.
    }
}
