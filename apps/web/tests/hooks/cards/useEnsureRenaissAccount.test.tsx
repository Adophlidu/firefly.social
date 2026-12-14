/// @vitest-environment jsdom
import { FireflyApiError } from '@dimensiondev/utils/error';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { useEnsureRenaissAccount } from '#/hooks/cards/useEnsureRenaissAccount.js';
import type { RenaissAccount } from '@dimensiondev/renaiss/types';

const { createAccountMock, getAccountMock } = vi.hoisted(() => ({
    createAccountMock: vi.fn(),
    getAccountMock: vi.fn(),
}));

vi.mock('#/providers/firefly/cards/createRenaissAccount.js', () => ({ createRenaissAccount: createAccountMock }));
vi.mock('#/providers/firefly/cards/getRenaissAccount.js', () => ({ getRenaissAccount: getAccountMock }));
// createAccount runs with the wallet's PIN hash; the user has no PIN here.
vi.mock('#/providers/firefly/cards/withWalletPinCode.js', () => ({
    withWalletPinCode: (submit: (hash?: string) => Promise<unknown>) => submit(undefined),
}));
vi.mock('#/store/useProfileStore/useFireflyProfileStore.js', () => ({
    useFireflyProfileStore: { getState: () => ({ currentProfileSession: { profileId: 'p1' } }) },
}));

function account(ready: boolean): RenaissAccount {
    return {
        network: 'mainnet',
        chainId: 56,
        ready,
        onboarded: ready,
        ownerWalletAddress: ready ? '0x5afe' : null,
        depositAddress: ready ? '0x5afe' : null,
        fireflyWalletAddress: null,
        permit2Approved: ready,
    };
}

/** The Safe is deployed but Permit2 is still pending. */
function addressOnly(): RenaissAccount {
    return {
        ...account(false),
        onboarded: true,
        ownerWalletAddress: '0x5afe',
        depositAddress: '0x5afe',
    };
}

function setup() {
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const view = renderHook(() => useEnsureRenaissAccount(), { wrapper });
    return { ...view, queryClient };
}

beforeEach(() => {
    vi.useFakeTimers();
    createAccountMock.mockReset();
    getAccountMock.mockReset();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('useEnsureRenaissAccount', () => {
    test('resolves from the cache without calling createAccount when already ready', async () => {
        const { result, queryClient } = setup();
        queryClient.setQueryData(CARDS_QUERY_KEYS.account('p1'), account(true));

        await act(async () => {
            await result.current.ensureAccount();
        });

        expect(createAccountMock).not.toHaveBeenCalled();
        expect(result.current.status).toBe('ready');
    });

    test('resolves when createAccount returns a ready account', async () => {
        createAccountMock.mockResolvedValue(account(true));
        const { result, queryClient } = setup();

        await act(async () => {
            await expect(result.current.ensureAccount()).resolves.toMatchObject({ ready: true });
        });

        expect(getAccountMock).not.toHaveBeenCalled();
        expect(result.current.status).toBe('ready');
        expect(queryClient.getQueryData(CARDS_QUERY_KEYS.account('p1'))).toMatchObject({ ready: true });
    });

    test('treats 2700 as in progress and polls every 3 s until ready', async () => {
        createAccountMock.mockRejectedValue(new FireflyApiError('in progress', 2700));
        getAccountMock
            .mockResolvedValueOnce(account(false))
            .mockRejectedValueOnce(new FireflyApiError('in progress', 2700))
            .mockResolvedValueOnce(account(true));
        const { result } = setup();

        let promise: Promise<RenaissAccount> | undefined;
        act(() => {
            promise = result.current.ensureAccount();
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(0);
        });
        expect(result.current.status).toBe('polling');
        // A failed createAccount is followed by a poll right away.
        expect(getAccountMock).toHaveBeenCalledTimes(1);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000 * 2);
        });
        await act(async () => {
            await expect(promise).resolves.toMatchObject({ ready: true });
        });
        expect(getAccountMock).toHaveBeenCalledTimes(3);
        expect(createAccountMock).toHaveBeenCalledTimes(1);
        expect(result.current.status).toBe('ready');
    });

    test('with `until: deposit` resolves once the Safe is deployed, before the account is ready', async () => {
        createAccountMock.mockReturnValue(new Promise(() => {}));
        getAccountMock.mockResolvedValueOnce(account(false)).mockResolvedValue(addressOnly());
        const { result, queryClient } = setup();

        let promise: Promise<RenaissAccount> | undefined;
        act(() => {
            promise = result.current.ensureAccount({ until: 'deposit' });
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(0);
        });
        expect(result.current.status).toBe('creating');

        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000 * 2);
        });
        await act(async () => {
            await expect(promise).resolves.toMatchObject({ ready: false, depositAddress: '0x5afe' });
        });
        expect(result.current.status).toBe('ready');
        expect(queryClient.getQueryData(CARDS_QUERY_KEYS.account('p1'))).toMatchObject({ depositAddress: '0x5afe' });
    });

    test('stops polling on other GET account errors', async () => {
        createAccountMock.mockResolvedValue(account(false));
        getAccountMock.mockRejectedValue(new FireflyApiError('SIWE failed', 2702));
        const { result } = setup();

        let promise: Promise<RenaissAccount> | undefined;
        act(() => {
            promise = result.current.ensureAccount();
        });
        const assertion = expect(promise).rejects.toMatchObject({ code: 2702 });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000);
        });
        await assertion;
        expect(getAccountMock).toHaveBeenCalledTimes(1);
        expect(result.current.status).toBe('error');
    });
});
