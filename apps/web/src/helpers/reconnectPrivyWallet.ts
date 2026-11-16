import { SessionType } from '@dimensiondev/enums';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import {
    ConnectionController as CoreConnectionController,
    ConnectorController as CoreConnectorController,
} from '@reown/appkit-controllers';

import { privySolanaProvider } from '#/connectors/PrivySolanaWalletAdapter.js';
import { PRIVY_CONNECTOR_ID } from '#/constants/privy.js';
import { getSessionFromStorage } from '#/helpers/getSessionFromStorage.js';
import { logger } from '#/libs/Logger.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';

// The Privy connector registers only once the appkit chunk (configs/appkit.ts) has
// loaded; FireflyWallet can mount before that.
const CONNECTOR_POLL_INTERVAL = 250;
const CONNECTOR_POLL_ATTEMPTS = 60; // 15s cap

let reconnectPrivyWalletTask: Promise<void> | null = null;

// AppKit rethrows the provider's error as `originalError`, which in turn wraps the
// wallet-adapter error as `error`; the tracker shows only the outer message, so
// report the innermost one alongside it.
function describeRootCause(error: unknown) {
    let current = error;
    for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth += 1) {
        const inner: unknown =
            Reflect.get(current, 'originalError') ?? Reflect.get(current, 'error') ?? Reflect.get(current, 'cause');
        if (!inner) break;
        current = inner;
    }

    return current instanceof Error ? `${current.name}: ${current.message}` : `${current}`;
}

function getPrivyEvmConnector() {
    const privyConnector = CoreConnectorController.state.connectors.find(
        (connector) => connector.id === PRIVY_CONNECTOR_ID,
    );
    return privyConnector?.connectors?.find((connector) => connector.chain === 'eip155');
}

async function waitForPrivyEvmConnector() {
    for (let attempt = 0; attempt < CONNECTOR_POLL_ATTEMPTS; attempt += 1) {
        const evmConnector = getPrivyEvmConnector();
        if (evmConnector) return evmConnector;
        await new Promise((resolve) => setTimeout(resolve, CONNECTOR_POLL_INTERVAL));
    }

    return getPrivyEvmConnector();
}

async function reconnectPrivyWalletInternal() {
    // The host-side connect path is backend-driven (PrivyConnector.getAccounts reads
    // queryMyAllConnections), so the only real prerequisite is a Firefly session —
    // not the iframe's bridge flag: a suspended iframe must not keep the host wallet
    // unlinked.
    if (!getSessionFromStorage(SessionType.Firefly)) return;

    const { isConnected } = useFireflyWalletStore.getState();
    if (isConnected) return;

    logger.info('[privy] reconnect privy wallet');

    // Reconnect EVM wallet. When the Privy connector has not registered yet, return
    // without latching isConnected so the iframe's periodic AUTHORIZED retries (or a
    // remount) can try again — a skipped attempt must not become permanent.
    const currentEvmId = CoreConnectorController.getConnectorId('eip155');
    if (!currentEvmId || currentEvmId === PRIVY_CONNECTOR_ID) {
        const evmConnector = await waitForPrivyEvmConnector();
        if (!evmConnector) {
            logger.warn('[privy] privy evm connector not registered yet, retry later');
            return;
        }
        await runInSafeAsync(() => CoreConnectionController.connectExternal(evmConnector, 'eip155'), {
            onError: (error) =>
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'reconnectPrivyWallet',
                    op: 'connectExternalEvm',
                }),
        });
        logger.info('[privy] reconnect privy evm wallet successful');
    }

    // Reconnect Solana wallet. A failure must not abort the reconnect; it is reported
    // and isConnected still latches below, so it is not retried until a reload.
    const currentSolanaId = CoreConnectorController.getConnectorId('solana');
    if (!currentSolanaId || currentSolanaId === PRIVY_CONNECTOR_ID) {
        await runInSafeAsync(
            () => CoreConnectionController.connectExternal(privySolanaProvider, privySolanaProvider.chain),
            {
                onError: (error) =>
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'reconnectPrivyWallet',
                        op: 'connectExternalSolana',
                        cause: describeRootCause(error),
                    }),
            },
        );
        logger.info('[privy] reconnect privy solana wallet successful');
    }

    useFireflyWalletStore.getState().setIsConnected(true);
}

export async function reconnectPrivyWallet() {
    if (reconnectPrivyWalletTask) return reconnectPrivyWalletTask;

    reconnectPrivyWalletTask = (async () => {
        try {
            await reconnectPrivyWalletInternal();
        } catch (error) {
            captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'reconnectPrivyWallet' });
            logger.error('[privy] reconnect privy wallet failed', error);
        } finally {
            reconnectPrivyWalletTask = null;
        }
    })();

    return reconnectPrivyWalletTask;
}
