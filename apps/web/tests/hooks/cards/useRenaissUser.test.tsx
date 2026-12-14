/// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useRenaissUser } from '#/hooks/cards/useRenaissUser.js';

const mocks = vi.hoisted(() => ({ getRenaissUser: vi.fn(), cardsFlag: { current: true } }));

vi.mock('#/providers/firefly/cards/getRenaissUser.js', () => ({ getRenaissUser: mocks.getRenaissUser }));
vi.mock('#/constants/featureFlags.js', () => ({
    FEATURE_FLAGS: {
        get cards() {
            return mocks.cardsFlag.current;
        },
    },
}));

const WALLET = '0x1111111111111111111111111111111111111111';

function renderUser(address?: string | null) {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    return renderHook(() => useRenaissUser(address), { wrapper });
}

beforeEach(() => {
    mocks.getRenaissUser.mockReset();
    mocks.cardsFlag.current = true;
});

describe('useRenaissUser', () => {
    test('stays idle without an EVM address', () => {
        for (const address of [undefined, null, '', 'vitalik.eth', '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU']) {
            const { result } = renderUser(address);
            expect(result.current.hasAccount).toBe(false);
            expect(result.current.accountAddress).toBeNull();
        }
        expect(mocks.getRenaissUser).not.toHaveBeenCalled();
    });

    test('exposes the Safe of an account', async () => {
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: '0xSafe' });
        const { result } = renderUser(WALLET);

        await waitFor(() => expect(result.current.hasAccount).toBe(true));
        expect(result.current.accountAddress).toBe('0xSafe');
        expect(result.current.user?.address).toBe(WALLET);
    });

    test('reports no account when the backend has none or no Safe', async () => {
        mocks.getRenaissUser.mockResolvedValueOnce(null);
        const none = renderUser(WALLET);
        await waitFor(() => expect(none.result.current.isSuccess).toBe(true));
        expect(none.result.current.hasAccount).toBe(false);

        mocks.getRenaissUser.mockResolvedValueOnce({ address: WALLET, depositAddress: null });
        const noSafe = renderUser(WALLET);
        await waitFor(() => expect(noSafe.result.current.isSuccess).toBe(true));
        expect(noSafe.result.current.hasAccount).toBe(false);
    });

    test('never requests while the Cards flag is off', async () => {
        mocks.cardsFlag.current = false;
        mocks.getRenaissUser.mockResolvedValue({ address: WALLET, depositAddress: '0xSafe' });
        const { result } = renderUser(WALLET);

        await Promise.resolve();
        expect(mocks.getRenaissUser).not.toHaveBeenCalled();
        expect(result.current.hasAccount).toBe(false);
    });
});
