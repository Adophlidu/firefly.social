import { describe, expect, test, vi } from 'vitest';

import {
    type EnsureRenaissAccountParams,
    ensureRenaissAccount,
    RenaissAccountTimeoutError,
} from '#/ensureRenaissAccount.js';
import type { RenaissAccount } from '#/types.js';

function account(extra: Partial<RenaissAccount> = {}): RenaissAccount {
    return {
        network: 'mainnet',
        chainId: 56,
        ready: false,
        onboarded: false,
        ownerWalletAddress: null,
        depositAddress: null,
        fireflyWalletAddress: null,
        permit2Approved: false,
        ...extra,
    };
}

/** The hosted EOA exists (a deposit can land) but the approvals are still pending. */
const WITH_ADDRESS = {
    onboarded: true,
    status: 'pending' as const,
    ownerWalletAddress: '0xe0a',
    depositAddress: '0xe0a',
};
const EMPTY = account();
const ADDRESS_ONLY = account(WITH_ADDRESS);
const READY = account({ ...WITH_ADDRESS, ready: true, status: 'ready', permit2Approved: true });

class ApiError extends Error {
    constructor(readonly code: number) {
        super(`code ${code}`);
    }
}

/** A createAccount request still running. */
function pending<T>() {
    return new Promise<T>(() => {});
}

/** A virtual clock: `delay` advances it and resolves at once, so no fake timers are needed. */
function run(params: Partial<EnsureRenaissAccountParams> & Pick<EnsureRenaissAccountParams, 'createAccount'>) {
    let time = 0;
    const getAccount = params.getAccount ?? vi.fn(async () => EMPTY);
    const onStatus = vi.fn();
    const promise = ensureRenaissAccount({
        getAccount,
        onStatus,
        now: () => time,
        delay: async (ms) => {
            time += ms;
        },
        ...params,
    });
    return { promise, getAccount, onStatus, elapsed: () => time };
}

describe('ensureRenaissAccount', () => {
    test('resolves when createAccount returns a ready account', async () => {
        const createAccount = vi.fn(async () => READY);
        const onAccount = vi.fn();
        const { promise, onStatus } = run({ createAccount, onAccount });

        await expect(promise).resolves.toBe(READY);
        expect(createAccount).toHaveBeenCalledTimes(1);
        expect(onAccount).toHaveBeenCalledWith(READY);
        expect(onStatus).toHaveBeenCalledWith('creating');
    });

    test('polls every 1.5 s while createAccount is still running', async () => {
        const getAccount = vi
            .fn()
            .mockResolvedValueOnce(EMPTY)
            .mockResolvedValueOnce(ADDRESS_ONLY)
            .mockResolvedValue(READY);
        const { promise, onStatus, elapsed } = run({ createAccount: pending, getAccount });

        await expect(promise).resolves.toBe(READY);
        expect(getAccount).toHaveBeenCalledTimes(3);
        expect(elapsed()).toBe(4_500);
        // The first attempt never ended.
        expect(onStatus).not.toHaveBeenCalledWith('polling');
    });

    test('polls GET account after createAccount fails with 1000', async () => {
        const createAccount = vi.fn().mockRejectedValue(new ApiError(1000));
        const getAccount = vi.fn().mockResolvedValueOnce(EMPTY).mockResolvedValue(READY);
        const { promise, onStatus } = run({ createAccount, getAccount });

        await expect(promise).resolves.toBe(READY);
        expect(createAccount).toHaveBeenCalledTimes(1);
        expect(onStatus).toHaveBeenLastCalledWith('polling');
    });

    test('calls createAccount again 30 s after a rejected request, and the second call resumes', async () => {
        const createAccount = vi
            .fn()
            .mockRejectedValueOnce(new TypeError('Failed to fetch'))
            .mockResolvedValueOnce(READY);
        const { promise, elapsed } = run({ createAccount });

        await expect(promise).resolves.toBe(READY);
        expect(createAccount).toHaveBeenCalledTimes(2);
        expect(elapsed()).toBeGreaterThanOrEqual(30_000);
        expect(elapsed()).toBeLessThan(40_000);
    });

    test('with `until: deposit` resolves once the hosted EOA exists, before `ready`', async () => {
        const getAccount = vi.fn().mockResolvedValueOnce(EMPTY).mockResolvedValue(ADDRESS_ONLY);
        const { promise } = run({ createAccount: pending, getAccount, until: 'deposit' });

        await expect(promise).resolves.toMatchObject({ ready: false, depositAddress: '0xe0a' });
        expect(getAccount).toHaveBeenCalledTimes(2);
    });

    test('ends at once with a createAccount error `isAbortError` accepts (a dismissed PIN prompt)', async () => {
        const cancelled = new Error('Pin code entry was cancelled');
        const createAccount = vi.fn().mockRejectedValue(cancelled);
        const getAccount = vi.fn(async () => EMPTY);
        const { promise, elapsed } = run({ createAccount, getAccount, isAbortError: (error) => error === cancelled });

        await expect(promise).rejects.toBe(cancelled);
        expect(createAccount).toHaveBeenCalledTimes(1);
        expect(elapsed()).toBeLessThan(30_000);
    });

    test('waits through errors `isInProgressError` accepts and rethrows the others', async () => {
        const isInProgressError = (error: unknown) => error instanceof ApiError && error.code === 2704;
        const getAccount = vi.fn().mockRejectedValueOnce(new ApiError(2704)).mockRejectedValue(new ApiError(1001));
        const { promise } = run({ createAccount: pending, getAccount, isInProgressError });

        await expect(promise).rejects.toMatchObject({ code: 1001 });
        expect(getAccount).toHaveBeenCalledTimes(2);
    });

    test('resolves on `status: ready` even without `ready: true`', async () => {
        const statusReady = account({ ...WITH_ADDRESS, permit2Approved: true, status: 'ready', ready: false });
        const createAccount = vi.fn(async () => account({ status: 'pending' }));
        const getAccount = vi.fn().mockResolvedValue(statusReady);
        const { promise } = run({ createAccount, getAccount });

        await expect(promise).resolves.toBe(statusReady);
        expect(createAccount).toHaveBeenCalledTimes(1);
    });

    test('keeps polling a `pending` account and re-posts createAccount only after 3 minutes', async () => {
        const PENDING = account({ onboarded: true, status: 'pending' });
        let clock = () => 0;
        const postedAt: number[] = [];
        const createAccount = vi.fn(async () => {
            postedAt.push(clock());
            return PENDING;
        });
        const getAccount = vi.fn(async () => (clock() >= 200_000 ? READY : PENDING));
        const setup = run({ createAccount, getAccount });
        clock = setup.elapsed;

        await expect(setup.promise).resolves.toBe(READY);
        expect(createAccount).toHaveBeenCalledTimes(2);
        // The first createAccount answered `pending` at 0 s; no re-post before 3 minutes.
        expect(postedAt[0]).toBe(0);
        expect(postedAt[1]).toBeGreaterThanOrEqual(180_000);
        expect(postedAt[1]).toBeLessThan(190_000);
    });

    test('re-posts createAccount 30 s after an attempt that left the account `none`', async () => {
        const NONE = account({ status: 'none' });
        const createAccount = vi.fn().mockResolvedValueOnce(NONE).mockResolvedValueOnce(READY);
        const getAccount = vi.fn(async () => NONE);
        const { promise, elapsed } = run({ createAccount, getAccount });

        await expect(promise).resolves.toBe(READY);
        expect(createAccount).toHaveBeenCalledTimes(2);
        expect(elapsed()).toBeGreaterThanOrEqual(30_000);
        expect(elapsed()).toBeLessThan(40_000);
    });

    test('gives up after 5 minutes, retrying createAccount every ~30 s', async () => {
        const createAccount = vi.fn(async () => EMPTY);
        const { promise, elapsed } = run({ createAccount });

        await expect(promise).rejects.toBeInstanceOf(RenaissAccountTimeoutError);
        expect(elapsed()).toBe(5 * 60 * 1_000);
        expect(createAccount.mock.calls.length).toBeGreaterThanOrEqual(9);
        expect(createAccount.mock.calls.length).toBeLessThanOrEqual(11);
    });
});
