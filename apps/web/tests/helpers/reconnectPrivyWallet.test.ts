import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const connectExternalMock = vi.hoisted(() => vi.fn());
const getConnectorIdMock = vi.hoisted(() => vi.fn());
const getSessionFromStorageMock = vi.hoisted(() => vi.fn());

vi.mock('@reown/appkit-controllers', () => ({
    ConnectorController: {
        state: { connectors: [] as Array<{ id: string; connectors?: Array<{ chain: string }> }> },
        getConnectorId: getConnectorIdMock,
    },
    ConnectionController: {
        connectExternal: connectExternalMock,
    },
}));

vi.mock('#/connectors/PrivySolanaWalletAdapter.js', () => ({
    privySolanaProvider: { chain: 'solana' },
}));

vi.mock('#/helpers/getSessionFromStorage.js', () => ({
    getSessionFromStorage: getSessionFromStorageMock,
}));

vi.mock('@dimensiondev/exception-tracker', () => ({
    captureException: vi.fn(),
    ExceptionId: { RUNTIME_ERROR: 'RUNTIME_ERROR' },
}));

import { captureException } from '@dimensiondev/exception-tracker';
import { ConnectorController, type Connector } from '@reown/appkit-controllers';

import { PRIVY_CONNECTOR_ID } from '#/constants/privy.js';
import { reconnectPrivyWallet } from '#/helpers/reconnectPrivyWallet.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';

const privyEvmConnector = {
    id: 'firefly-privy-evm',
    type: 'EXTERNAL',
    name: 'Firefly Privy (EVM)',
    chain: 'eip155',
} satisfies Connector;

function registerPrivyConnector() {
    ConnectorController.state.connectors = [
        {
            id: PRIVY_CONNECTOR_ID,
            type: 'MULTI_CHAIN',
            name: 'Privy',
            chain: 'eip155',
            connectors: [privyEvmConnector],
        },
    ];
}

describe('reconnectPrivyWallet', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        ConnectorController.state.connectors = [];
        getConnectorIdMock.mockReturnValue(undefined);
        connectExternalMock.mockResolvedValue(undefined);
        getSessionFromStorageMock.mockReturnValue({});
        useFireflyWalletStore.getState().setIsAuthorized(false);
        useFireflyWalletStore.getState().setIsConnected(false);
    });

    afterEach(() => {
        vi.useRealTimers();
        useFireflyWalletStore.getState().setIsConnected(false);
    });

    it('does nothing without a Firefly session', async () => {
        getSessionFromStorageMock.mockReturnValue(null);

        await reconnectPrivyWallet();

        expect(connectExternalMock).not.toHaveBeenCalled();
        expect(useFireflyWalletStore.getState().isConnected).toBe(false);
    });

    it('does not latch isConnected when the privy connector never registers', async () => {
        vi.useFakeTimers();

        const task = reconnectPrivyWallet();
        await vi.runAllTimersAsync(); // exhaust the 15s bounded wait
        await task;

        expect(connectExternalMock).not.toHaveBeenCalled();
        expect(useFireflyWalletStore.getState().isConnected).toBe(false);
    });

    it('connects EVM and Solana once the connector registers, and latches isConnected', async () => {
        registerPrivyConnector();

        await reconnectPrivyWallet();

        expect(connectExternalMock).toHaveBeenCalledWith(privyEvmConnector, 'eip155');
        expect(connectExternalMock).toHaveBeenCalledWith({ chain: 'solana' }, 'solana');
        expect(useFireflyWalletStore.getState().isConnected).toBe(true);
    });

    it('skips the EVM leg when another connector is active, but still latches', async () => {
        getConnectorIdMock.mockImplementation((chain: string) => (chain === 'eip155' ? 'metaMask' : undefined));

        await reconnectPrivyWallet();

        expect(connectExternalMock).toHaveBeenCalledTimes(1);
        expect(connectExternalMock).toHaveBeenCalledWith({ chain: 'solana' }, 'solana');
        expect(useFireflyWalletStore.getState().isConnected).toBe(true);
    });

    it('does not reconnect when already latched', async () => {
        useFireflyWalletStore.getState().setIsConnected(true);

        await reconnectPrivyWallet();

        expect(connectExternalMock).not.toHaveBeenCalled();
    });

    it('still latches when the Solana leg throws', async () => {
        registerPrivyConnector();
        connectExternalMock.mockImplementation(async (connector: { chain: string }) => {
            if (connector.chain === 'solana') throw new Error('solana down');
        });

        await reconnectPrivyWallet();

        expect(useFireflyWalletStore.getState().isConnected).toBe(true);
    });

    it('reports the innermost cause of a Solana failure', async () => {
        registerPrivyConnector();
        // AppKit's error boundary -> provider error -> wallet-adapter error.
        const notReady = Object.assign(new Error(''), { name: 'WalletNotReadyError' });
        const providerError = Object.assign(new Error('Failed to connect to Privy Solana Wallet'), {
            name: 'WalletNotConnectedError',
            error: notReady,
        });
        const appKitError = Object.assign(new Error('Failed to connect to Privy Solana Wallet'), {
            name: 'AppKitError',
            originalError: providerError,
        });
        connectExternalMock.mockImplementation(async (connector: { chain: string }) => {
            if (connector.chain === 'solana') throw appKitError;
        });

        await reconnectPrivyWallet();

        expect(captureException).toHaveBeenCalledWith('RUNTIME_ERROR', appKitError, {
            handler: 'reconnectPrivyWallet',
            op: 'connectExternalSolana',
            cause: 'WalletNotReadyError: ',
        });
    });
});
