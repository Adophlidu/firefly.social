/// @vitest-environment jsdom

import { WalletSource } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { createPrivyWallet, getAllConnectionsFormatted, loginState, pathnameState } = vi.hoisted(() => ({
    createPrivyWallet: vi.fn(),
    getAllConnectionsFormatted: vi.fn(),
    loginState: { current: true },
    pathnameState: { current: '/home' },
}));

vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => loginState.current }));
vi.mock('#/esm/navigation.js', () => ({ usePathname: () => pathnameState.current }));
vi.mock('@dimensiondev/hooks/useMediaQuery', () => ({ useMediaQuery: () => true }));
vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({ getAllConnectionsFormatted }));
// Only here to prove nothing reaches it: the dock must never create a wallet.
vi.mock('#/providers/firefly/endpoint/createPrivyWallet.js', () => ({ createPrivyWallet }));

import { useWalletDockPresence } from '#/hooks/useWalletDockPresence.js';
import { useGlobalState } from '#/store/useGlobalStore.js';
import { useWalletStackStore } from '#/store/useWalletStackStore.js';

function privyConnections(count: number) {
    return {
        connected: Array.from({ length: count }, (_, index) => ({
            source: WalletSource.Privy,
            platform: 'eth',
            address: `0x${index}`,
        })),
    };
}

let queryClient: QueryClient;

function renderPresence(isWalletMountable = true) {
    const wrapper = ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: queryClient }, children);
    return renderHook(() => useWalletDockPresence(isWalletMountable), { wrapper });
}

function openWallet() {
    act(() => useGlobalState.getState().updateFireflyWalletIsOpen(true));
}

beforeEach(() => {
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    getAllConnectionsFormatted.mockResolvedValue(privyConnections(2));
    useWalletStackStore.setState({ active: true });
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    queryClient.clear();
    loginState.current = true;
    pathnameState.current = '/home';
    useWalletStackStore.setState({ active: false });
    useGlobalState.getState().updateFireflyWalletIsOpen(false);
});

describe('useWalletDockPresence', () => {
    test('finds the closed wallet from the account’s Privy connections', async () => {
        const { result } = renderPresence();

        await waitFor(() => expect(result.current.isPresent).toBe(true));
        expect(result.current).toEqual({ isPresent: true, isOpen: false, closedAffordance: 'peek' });

        openWallet();
        expect(result.current.isOpen).toBe(true);
    });

    test('never creates a wallet for an account without one', async () => {
        getAllConnectionsFormatted.mockResolvedValue(privyConnections(1));
        const { result } = renderPresence();

        await waitFor(() => expect(getAllConnectionsFormatted).toHaveBeenCalled());
        await act(async () => {});

        expect(result.current).toEqual({ isPresent: false, isOpen: false, closedAffordance: 'none' });
        expect(createPrivyWallet).not.toHaveBeenCalled();
    });

    test.each([
        ['in the native app or on a whiteboard route', { mountable: false, login: true, active: true }],
        ['while signed out', { mountable: true, login: false, active: true }],
        ['before the wallet stack is active', { mountable: true, login: true, active: false }],
    ])('reads nothing %s', async (_label, { mountable, login, active }) => {
        loginState.current = login;
        useWalletStackStore.setState({ active });
        const { result } = renderPresence(mountable);
        await act(async () => {});

        expect(getAllConnectionsFormatted).not.toHaveBeenCalled();
        expect(result.current).toEqual({ isPresent: false, isOpen: false, closedAffordance: 'none' });
    });

    test('is absent on pages without the wallet, and shown on on-demand pages only while open', async () => {
        pathnameState.current = '/settings/general';
        const { result, rerender } = renderPresence();
        await waitFor(() => expect(getAllConnectionsFormatted).toHaveBeenCalled());
        await act(async () => {});
        expect(result.current.isPresent).toBe(false);

        pathnameState.current = '/chat/abc';
        rerender();
        expect(result.current.isPresent).toBe(false);

        openWallet();
        expect(result.current).toEqual({ isPresent: true, isOpen: true, closedAffordance: 'peek' });
    });

    describe('an open request the wallet answers with its opening placeholder', () => {
        test('takes column 0 before the wallet stack is active', () => {
            useWalletStackStore.setState({ active: false });
            const { result } = renderPresence();

            openWallet();

            expect(result.current.isOpen).toBe(true);
            expect(getAllConnectionsFormatted).not.toHaveBeenCalled();
        });

        test('takes column 0 while the wallet lookup runs', () => {
            getAllConnectionsFormatted.mockReturnValue(new Promise(() => {}));
            const { result } = renderPresence();

            openWallet();

            expect(result.current.isOpen).toBe(true);
        });

        test('takes column 0 while the wallet is being created elsewhere', async () => {
            getAllConnectionsFormatted.mockResolvedValue(privyConnections(1));
            const { result } = renderPresence();
            await waitFor(() => expect(getAllConnectionsFormatted).toHaveBeenCalled());
            openWallet();
            await act(async () => {});
            expect(result.current.isOpen).toBe(false);

            // FireflyWallet's useIsCreatedPrivyWallet runs this query; the dock only watches it.
            act(() => {
                queryClient
                    .fetchQuery({ queryKey: ['create-privy-wallet', 'p1', true], queryFn: () => new Promise(() => {}) })
                    // Cancelled by the cleanup's `clear()`.
                    .catch(() => undefined);
            });

            await waitFor(() => expect(result.current.isOpen).toBe(true));
        });

        test('is nothing in the native app or on a whiteboard route', () => {
            useWalletStackStore.setState({ active: false });
            const { result } = renderPresence(false);

            openWallet();

            expect(result.current.isOpen).toBe(false);
        });
    });
});
