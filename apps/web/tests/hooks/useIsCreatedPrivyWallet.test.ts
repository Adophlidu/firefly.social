/// @vitest-environment jsdom

import { NetworkType } from '@dimensiondev/enums';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
    getPrivyUser: vi.fn(),
    createPrivyWallet: vi.fn(),
    client: { current: null as unknown },
}));

vi.mock('#/configs/queryClient.js', async () => {
    const { QueryClient } = await import('@tanstack/react-query');
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    mocks.client.current = client;
    return { queryClient: client };
});
vi.mock('#/hooks/useIsLoginFirefly.js', () => ({ useIsLoginFirefly: () => true }));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: () => ({ currentProfileSession: { profileId: 'account-a' } }),
}));
vi.mock('#/providers/firefly/SessionHolder.js', () => ({
    fireflySessionHolder: { session: { profileId: 'account-a' } },
}));
vi.mock('#/providers/firefly/endpoint/getPrivyUser.js', () => ({ getPrivyUser: mocks.getPrivyUser }));
vi.mock('#/providers/firefly/endpoint/createPrivyWallet.js', () => ({ createPrivyWallet: mocks.createPrivyWallet }));
vi.mock('#/providers/firefly/endpoint/getAllConnectionsFormatted.js', () => ({
    getAllConnectionsFormatted: vi.fn(async () => ({ connected: [] })),
}));
vi.mock('@dimensiondev/exception-tracker', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@dimensiondev/exception-tracker')>()),
    captureException: vi.fn(),
}));

import { useIsCreatedPrivyWallet } from '#/hooks/useIsCreatedPrivyWallet.js';

const EVM = '0x9B30000000000000000000000000000000000001';
const SOLANA = 'A4Vemj1111111111111111111111111111111111111';

function renderIsCreated() {
    // The hook and the helpers it calls must share one client, as in the app.
    const client = mocks.client.current as QueryClient;
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    return renderHook(() => useIsCreatedPrivyWallet(), { wrapper });
}

afterEach(() => {
    cleanup();
    (mocks.client.current as QueryClient).clear();
    vi.clearAllMocks();
});

describe('useIsCreatedPrivyWallet', () => {
    test('creates the wallet when the lookup finds none', async () => {
        mocks.getPrivyUser.mockResolvedValue(null);
        mocks.createPrivyWallet.mockResolvedValue({
            accountId: 'account',
            userId: 'user',
            createAt: 0,
            wallets: [
                { publicAddress: EVM, chain: NetworkType.Ethereum, verified_at: 0 },
                { publicAddress: SOLANA, chain: NetworkType.Solana, verified_at: 0 },
            ],
        });

        const { result } = renderIsCreated();

        await waitFor(() => expect(result.current.isCreatedPrivyWallet).toBe(true));
        expect(mocks.createPrivyWallet).toHaveBeenCalledOnce();
    });

    test('never creates a wallet when the lookup itself fails', async () => {
        mocks.getPrivyUser.mockRejectedValue(new Error('lookup failed'));

        const { result } = renderIsCreated();

        await waitFor(() => expect(mocks.getPrivyUser).toHaveBeenCalled());
        await waitFor(() => expect(result.current.isResolving).toBe(false));
        expect(result.current.isCreatedPrivyWallet).toBe(false);
        expect(mocks.createPrivyWallet).not.toHaveBeenCalled();
    });
});
