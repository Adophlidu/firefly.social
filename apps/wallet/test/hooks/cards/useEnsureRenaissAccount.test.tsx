/// @vitest-environment jsdom

import type { RenaissAccount } from '@dimensiondev/renaiss/types';
import { notifyManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { useEnsureRenaissAccount } from '#/hooks/cards/useEnsureRenaissAccount.js';
import { createRenaissAccount, getRenaissAccount } from '#/providers/renaiss/renaissApi.js';
import { RenaissApiError } from '#/providers/renaiss/renaissEndpoint.js';
import { getRenaissAccountQueryOptions } from '#/queries/renaiss/getRenaissAccountQueryOptions.js';

vi.mock('#/store/fireflySession.js', async () => {
    const { atom } = await import('jotai');
    return { fireflySessionTokenAtom: atom<string | null>('session-token') };
});
vi.mock('#/providers/renaiss/renaissApi.js', () => ({
    createRenaissAccount: vi.fn(),
    getRenaissAccount: vi.fn(),
}));
// createAccount runs inside the payment PIN check; the user has no PIN here.
vi.mock('#/helpers/withPinCodeCheck.js', () => ({
    withPinCodeCheck: (callback: (pinCode?: string) => Promise<unknown>) => callback(),
}));

const create = vi.mocked(createRenaissAccount);
const get = vi.mocked(getRenaissAccount);

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };

function account(ready: boolean): RenaissAccount {
    return {
        network: 'mainnet',
        chainId: 56,
        ready,
        onboarded: ready,
        ownerWalletAddress: ready ? '0x5afe' : null,
        depositAddress: ready ? '0x5afe' : null,
        fireflyWalletAddress: '0xme',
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

/** A promise that never settles: a createAccount request still running. */
function pending<T>() {
    return new Promise<T>(() => {});
}

type HookResult = ReturnType<typeof useEnsureRenaissAccount>;

let root: Root;
let queryClient: QueryClient;
let hooks: HookResult[];

function Harness({ index }: { index: number }) {
    hooks[index] = useEnsureRenaissAccount();
    return null;
}

async function render(count = 1) {
    await act(async () => {
        root.render(
            createElement(
                QueryClientProvider,
                { client: queryClient },
                Array.from({ length: count }, (_, index) => createElement(Harness, { key: index, index })),
            ),
        );
    });
}

describe('useEnsureRenaissAccount', () => {
    beforeAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
        notifyManager.setNotifyFunction((callback) => act(callback));
    });

    afterAll(() => {
        reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
        notifyManager.setNotifyFunction((callback) => callback());
    });

    beforeEach(() => {
        vi.useFakeTimers();
        create.mockReset();
        get.mockReset();
        hooks = [];
        queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
        root = createRoot(document.createElement('div'));
    });

    afterEach(() => {
        act(() => root.unmount());
        vi.useRealTimers();
    });

    it('resolves the cached account without creating one', async () => {
        queryClient.setQueryData(getRenaissAccountQueryOptions().queryKey, account(true));
        await render();
        const onSetup = vi.fn();

        await act(async () => {
            await expect(hooks[0]!.ensureAccount({ onSetup })).resolves.toMatchObject({ ready: true });
        });
        expect(create).not.toHaveBeenCalled();
        expect(onSetup).not.toHaveBeenCalled();
        expect(hooks[0]!.status).toBe('ready');
    });

    it('resolves when createAccount returns a ready account', async () => {
        get.mockResolvedValueOnce(account(false));
        create.mockResolvedValueOnce(account(true));
        await render();
        const onSetup = vi.fn();

        await act(async () => {
            await expect(hooks[0]!.ensureAccount({ onSetup })).resolves.toMatchObject({ ready: true });
        });
        // The caller learns that a setup runs before createAccount resolves.
        expect(onSetup).toHaveBeenCalledTimes(1);
        // Only the initial read.
        expect(get).toHaveBeenCalledTimes(1);
        expect(hooks[0]!.status).toBe('ready');
        expect(queryClient.getQueryData(getRenaissAccountQueryOptions().queryKey)).toMatchObject({ ready: true });
    });

    it('treats 2700 as in progress and polls through 2699/2704 until the account is ready', async () => {
        create.mockRejectedValueOnce(new RenaissApiError('in progress', 2700));
        get.mockRejectedValueOnce(new RenaissApiError('not created', 2704))
            .mockRejectedValueOnce(new RenaissApiError('no key', 2699))
            .mockRejectedValueOnce(new RenaissApiError('not created', 2704))
            .mockResolvedValueOnce(account(false))
            .mockResolvedValueOnce(account(true));
        await render();

        let result: Promise<RenaissAccount>;
        await act(async () => {
            result = hooks[0]!.ensureAccount();
        });
        expect(hooks[0]!.status).toBe('polling');

        await act(async () => {
            await vi.advanceTimersByTimeAsync(9_000);
        });

        await expect(result!).resolves.toMatchObject({ ready: true, depositAddress: '0x5afe' });
        // The initial read, then four polls.
        expect(get).toHaveBeenCalledTimes(5);
        expect(create).toHaveBeenCalledTimes(1);
        expect(hooks[0]!.status).toBe('ready');
        expect(queryClient.getQueryData(getRenaissAccountQueryOptions().queryKey)).toMatchObject({ ready: true });
    });

    it('with `until: deposit` resolves once the Safe is deployed, before the account is ready', async () => {
        create.mockReturnValueOnce(pending());
        get.mockResolvedValueOnce(account(false))
            .mockResolvedValueOnce(account(false))
            .mockResolvedValue(addressOnly());
        await render();

        let result: Promise<RenaissAccount>;
        await act(async () => {
            result = hooks[0]!.ensureAccount({ until: 'deposit' });
        });
        expect(hooks[0]!.status).toBe('creating');

        await act(async () => {
            await vi.advanceTimersByTimeAsync(6_000);
        });

        await expect(result!).resolves.toMatchObject({ ready: false, depositAddress: '0x5afe' });
        expect(hooks[0]!.status).toBe('ready');
        expect(queryClient.getQueryData(getRenaissAccountQueryOptions().queryKey)).toMatchObject({
            ready: false,
            depositAddress: '0x5afe',
        });

        // The shared run goes on to `ready` in the background (and ends, so the next test starts clean).
        get.mockResolvedValue(account(true));
        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000);
        });
        expect(queryClient.getQueryData(getRenaissAccountQueryOptions().queryKey)).toMatchObject({ ready: true });
        expect(hooks[0]!.status).toBe('ready');
    });

    it('shares one createAccount between concurrent callers', async () => {
        let resolveCreate: (value: RenaissAccount) => void = () => {};
        create.mockReturnValueOnce(new Promise((resolve) => (resolveCreate = resolve)));
        get.mockResolvedValue(account(false));
        await render(2);

        let first: Promise<RenaissAccount>;
        let second: Promise<RenaissAccount>;
        await act(async () => {
            first = hooks[0]!.ensureAccount();
            second = hooks[1]!.ensureAccount();
            first = hooks[0]!.ensureAccount();
        });
        await act(async () => resolveCreate(account(true)));

        await expect(first!).resolves.toMatchObject({ ready: true });
        await expect(second!).resolves.toMatchObject({ ready: true });
        expect(create).toHaveBeenCalledTimes(1);
    });

    it('rethrows other GET account errors', async () => {
        get.mockResolvedValueOnce(account(false)).mockRejectedValue(new RenaissApiError('forbidden', 1001));
        create.mockReturnValueOnce(pending());
        await render();

        let result: Promise<RenaissAccount>;
        await act(async () => {
            result = hooks[0]!.ensureAccount();
            result.catch(() => {});
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(3_000);
        });

        await expect(result!).rejects.toMatchObject({ code: 1001 });
        expect(hooks[0]!.status).toBe('error');
    });
});
