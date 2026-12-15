/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const {
    chainState,
    connectionState,
    snackState,
    routerState,
    chainListeners,
    connectionListeners,
    snackListeners,
    closeWalletConnectModal,
    captureConnectWalletEvent,
    routerBack,
    routerNavigate,
    originalRouterPush,
    originalRouterGoBack,
    getConnections,
    reconnect,
    resetWcConnection,
    setWcError,
    snackHide,
    isPrivyAddress,
    mockWagmiConfig,
    transportClose,
    providerDisconnect,
    mockUniversalProvider,
} = vi.hoisted(() => ({
    chainState: { activeCaipAddress: undefined as string | undefined },
    connectionState: { wcUri: undefined as string | undefined, wcError: false },
    snackState: { message: '', variant: 'success' as string, open: false },
    routerState: { data: undefined as unknown },
    chainListeners: new Map<string, Set<(val: unknown) => void>>(),
    connectionListeners: new Map<string, Set<(val: unknown) => void>>(),
    snackListeners: new Map<string, Set<(val: unknown) => void>>(),
    closeWalletConnectModal: vi.fn(),
    captureConnectWalletEvent: vi.fn(),
    routerBack: vi.fn(),
    routerNavigate: vi.fn(),
    originalRouterPush: vi.fn(),
    originalRouterGoBack: vi.fn(),
    getConnections: vi.fn(() => [] as Array<{ accounts: string[] }>),
    reconnect: vi.fn(async () => []),
    resetWcConnection: vi.fn(),
    setWcError: vi.fn(),
    snackHide: vi.fn(),
    isPrivyAddress: vi.fn((_addr: string) => false),
    mockWagmiConfig: { id: 'mock-wagmi-config' },
    transportClose: vi.fn(async () => undefined),
    providerDisconnect: vi.fn(async () => undefined),
    mockUniversalProvider: { session: undefined as unknown },
}));

function subscribe(map: Map<string, Set<(val: unknown) => void>>, key: string, cb: (val: unknown) => void) {
    const set = map.get(key) ?? new Set();
    set.add(cb);
    map.set(key, set);
    return () => {
        set.delete(cb);
    };
}

function emit(map: Map<string, Set<(val: unknown) => void>>, key: string, val: unknown) {
    map.get(key)?.forEach((cb) => cb(val));
}

const mockRouterController = {
    state: routerState,
    push: originalRouterPush,
    goBack: originalRouterGoBack,
};

vi.mock('@reown/appkit-controllers', () => ({
    ChainController: {
        state: chainState,
        subscribeKey: (key: string, cb: (val: unknown) => void) => subscribe(chainListeners, key, cb),
    },
    ConnectionController: {
        state: connectionState,
        subscribeKey: (key: string, cb: (val: unknown) => void) => subscribe(connectionListeners, key, cb),
        resetWcConnection: () => {
            connectionState.wcUri = undefined;
            resetWcConnection();
        },
        setWcError: (val: boolean) => {
            connectionState.wcError = val;
            setWcError(val);
        },
    },
    RouterController: mockRouterController,
    SnackController: {
        state: snackState,
        subscribeKey: (key: string, cb: (val: unknown) => void) => subscribe(snackListeners, key, cb),
        hide: () => {
            snackState.message = '';
            snackState.variant = 'success';
            snackState.open = false;
            snackHide();
        },
    },
}));

vi.mock('@dimensiondev/ui/LoadErrorFallback', () => ({
    LoadErrorFallback: ({ description, onRetry }: { description?: ReactNode; onRetry?: () => void }) =>
        createElement(
            'div',
            { 'data-testid': 'wc-load-error' },
            createElement('span', null, description ?? 'Failed to load'),
            createElement('button', { type: 'button', onClick: onRetry }, 'Retry'),
        ),
}));

vi.mock('@tanstack/react-router', () => ({
    useLocation: () => ({ search: { name: 'WalletConnect', now: 1000 } }),
}));

vi.mock('wagmi/actions', () => ({
    getConnections,
    reconnect,
}));

vi.mock('#/configs/appkit.js', () => ({
    appkit: {
        getUniversalProvider: async () => ({
            session: mockUniversalProvider.session,
            client: {
                core: {
                    relayer: {
                        transportClose,
                        provider: { disconnect: providerDisconnect },
                    },
                },
            },
        }),
    },
}));

vi.mock('#/configs/wagmiClientLoader.js', () => ({
    loadWagmiClient: async () => ({ wagmiConfig: mockWagmiConfig }),
}));

vi.mock('#/controllers/openWalletConnectModal.js', () => ({
    closeWalletConnectModal,
}));

vi.mock('#/helpers/isPrivyAddress.js', () => ({
    isPrivyAddress,
}));

vi.mock('#/hooks/useWalletConnectContext.js', () => ({
    WalletConnectContext: {
        useContainer: () => ({ origin: 'settings' }),
    },
}));

vi.mock('#/modals/WalletConnectModal/routes.js', () => ({
    walletRouter: {
        navigate: routerNavigate,
        history: { back: routerBack },
    },
}));

vi.mock('#/providers/telemetry/captureConnectWalletEvent.js', () => ({
    captureConnectWalletEvent,
}));

const { default: ConnectingWcView, WC_URI_TIMEOUT_MS } =
    await import('#/modals/WalletConnectModal/ConnectingWcView.js');

const ADDR_INITIAL = '0x1111111111111111111111111111111111111111';
const ADDR_NEW = '0x2222222222222222222222222222222222222222';
const ADDR_PRIVY = '0x3333333333333333333333333333333333333333';

beforeEach(() => {
    vi.useFakeTimers();
    chainState.activeCaipAddress = undefined;
    connectionState.wcUri = undefined;
    connectionState.wcError = false;
    snackState.message = '';
    snackState.variant = 'success';
    snackState.open = false;
    mockRouterController.push = originalRouterPush;
    mockRouterController.goBack = originalRouterGoBack;
    chainListeners.clear();
    connectionListeners.clear();
    snackListeners.clear();
    vi.clearAllMocks();
    getConnections.mockReturnValue([]);
    isPrivyAddress.mockReturnValue(false);
    mockUniversalProvider.session = undefined;
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('ConnectingWcView', () => {
    test('does not close the modal on mount when the initial CAIP-10 address is already connected', async () => {
        chainState.activeCaipAddress = `eip155:1:${ADDR_INITIAL}`;

        render(createElement(ConnectingWcView));
        await act(async () => {
            await Promise.resolve();
        });

        expect(closeWalletConnectModal).not.toHaveBeenCalled();

        // Same address on another chain / different case is also ignored.
        await act(async () => {
            emit(chainListeners, 'activeCaipAddress', `eip155:10:${ADDR_INITIAL.toUpperCase().replace('0X', '0x')}`);
            await Promise.resolve();
        });

        expect(closeWalletConnectModal).not.toHaveBeenCalled();
    });

    test('ignores Privy addresses and closes with raw address after syncing wagmi for a new EVM wallet', async () => {
        isPrivyAddress.mockImplementation((addr: string) => addr.toLowerCase() === ADDR_PRIVY.toLowerCase());
        render(createElement(ConnectingWcView));

        await act(async () => {
            emit(chainListeners, 'activeCaipAddress', `eip155:1:${ADDR_PRIVY}`);
            await Promise.resolve();
        });
        expect(closeWalletConnectModal).not.toHaveBeenCalled();

        await act(async () => {
            emit(chainListeners, 'activeCaipAddress', `eip155:1:${ADDR_NEW}`);
            await Promise.resolve();
        });

        expect(reconnect).toHaveBeenCalledWith(mockWagmiConfig);
        expect(closeWalletConnectModal).toHaveBeenCalledWith({
            networkType: NetworkType.Ethereum,
            address: ADDR_NEW,
        });
        expect(captureConnectWalletEvent).toHaveBeenCalledTimes(1);
    });

    test('skips wagmi reconnect when the newly connected EVM address is already synced', async () => {
        getConnections.mockReturnValue([{ accounts: [ADDR_NEW] }]);
        render(createElement(ConnectingWcView));

        await act(async () => {
            emit(chainListeners, 'activeCaipAddress', `eip155:1:${ADDR_NEW}`);
            await Promise.resolve();
        });

        expect(reconnect).not.toHaveBeenCalled();
        expect(closeWalletConnectModal).toHaveBeenCalledWith({
            networkType: NetworkType.Ethereum,
            address: ADDR_NEW,
        });
    });

    test('shows LoadErrorFallback with snack error when WalletConnect fails and suppresses router goBack', () => {
        render(createElement(ConnectingWcView));

        act(() => {
            connectionState.wcError = true;
            emit(connectionListeners, 'wcError', true);
            snackState.message = 'Relay unavailable';
            snackState.variant = 'error';
            snackState.open = true;
            emit(snackListeners, 'open', true);
            mockRouterController.goBack();
        });

        expect(screen.getByTestId('wc-load-error')).toBeTruthy();
        expect(screen.getByText('Relay unavailable')).toBeTruthy();
        expect(routerBack).not.toHaveBeenCalled();
    });

    test('forwards non-error AppKit goBack to walletRouter.history.back', () => {
        render(createElement(ConnectingWcView));

        act(() => {
            mockRouterController.goBack();
        });

        expect(routerBack).toHaveBeenCalledTimes(1);
    });

    test('times out to LoadErrorFallback when no QR URI arrives and resets relay transport on Retry', async () => {
        const { container } = render(createElement(ConnectingWcView));
        const firstEl = container.querySelector('w3m-connecting-wc-view');
        expect(firstEl).toBeTruthy();

        await act(async () => {
            vi.advanceTimersByTime(WC_URI_TIMEOUT_MS);
            await Promise.resolve();
        });

        expect(resetWcConnection).toHaveBeenCalledTimes(1);
        expect(transportClose).toHaveBeenCalledTimes(1);
        expect(screen.getByTestId('wc-load-error')).toBeTruthy();

        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
            await Promise.resolve();
            await Promise.resolve();
        });

        expect(resetWcConnection).toHaveBeenCalledTimes(2);
        expect(transportClose).toHaveBeenCalledTimes(2);
        expect(setWcError).toHaveBeenLastCalledWith(false);
        expect(snackHide).toHaveBeenCalled();
        expect(screen.queryByTestId('wc-load-error')).toBeNull();
        const secondEl = container.querySelector('w3m-connecting-wc-view');
        expect(secondEl).toBeTruthy();
        expect(secondEl).not.toBe(firstEl);
    });

    test('does not close relay transport on timeout when an active WalletConnect session exists', async () => {
        mockUniversalProvider.session = { topic: 'active-session' };
        render(createElement(ConnectingWcView));

        await act(async () => {
            vi.advanceTimersByTime(WC_URI_TIMEOUT_MS);
            await Promise.resolve();
        });

        expect(transportClose).not.toHaveBeenCalled();
        expect(providerDisconnect).not.toHaveBeenCalled();
    });

    test('clears the QR timeout once wcUri arrives so scanning can take longer than the timeout', () => {
        render(createElement(ConnectingWcView));

        act(() => {
            connectionState.wcUri = 'wc:example-uri@2';
            emit(connectionListeners, 'wcUri', 'wc:example-uri@2');
            vi.advanceTimersByTime(WC_URI_TIMEOUT_MS * 4);
        });

        expect(screen.queryByTestId('wc-load-error')).toBeNull();
        expect(resetWcConnection).not.toHaveBeenCalled();
    });
});
