import { describe, expect, test, vi } from 'vitest';

import {
    assertTwitterAuthTransition,
    beginTwitterAuthTransition,
    runTwitterAuthCleanup,
    runTwitterAuthFollowUp,
    runTwitterAuthTransition,
    TwitterAuthBlockedError,
    TwitterAuthTransitionSupersededError,
} from '#/providers/twitter/AuthTransition.js';

describe('TwitterAuthTransition', () => {
    test('a cleanup supersedes an in-flight login and runs after it settles', async () => {
        const order: string[] = [];
        let finishLogin!: () => void;
        const transition = beginTwitterAuthTransition();
        const login = runTwitterAuthTransition(transition, async () => {
            order.push('login-start');
            await new Promise<void>((resolve) => {
                finishLogin = resolve;
            });
            order.push('login-finish');
        });
        await vi.waitFor(() => expect(order).toEqual(['login-start']));

        const cleanup = runTwitterAuthCleanup(async () => {
            order.push('cleanup');
        });
        finishLogin();

        await expect(login).rejects.toBeInstanceOf(TwitterAuthTransitionSupersededError);
        await cleanup;
        expect(order).toEqual(['login-start', 'login-finish', 'cleanup']);
    });

    test('a new login waits for a non-abortable cleanup to settle', async () => {
        const order: string[] = [];
        let finishCleanup!: () => void;
        const cleanup = runTwitterAuthCleanup(async () => {
            order.push('cleanup-start');
            await new Promise<void>((resolve) => {
                finishCleanup = resolve;
            });
            order.push('cleanup-finish');
        });
        await vi.waitFor(() => expect(order).toEqual(['cleanup-start']));

        const transition = beginTwitterAuthTransition();
        const login = runTwitterAuthTransition(transition, async () => {
            order.push('login');
        });
        await Promise.resolve();
        expect(order).toEqual(['cleanup-start']);

        finishCleanup();
        await Promise.all([cleanup, login]);
        expect(order).toEqual(['cleanup-start', 'cleanup-finish', 'login']);
        expect(() => assertTwitterAuthTransition(transition)).not.toThrow();
    });

    test('a cleanup that never settles releases the queue into a reload-required fail-closed state', async () => {
        vi.useFakeTimers();
        let finishCleanup!: () => void;
        const cleanup = runTwitterAuthCleanup(
            () =>
                new Promise<void>((resolve) => {
                    finishCleanup = resolve;
                }),
        );
        const cleanupOutcome = cleanup.catch((error: unknown) => error);
        await Promise.resolve();
        await Promise.resolve();

        const loginMutation = vi.fn();
        const transition = beginTwitterAuthTransition();
        const loginOutcome = runTwitterAuthTransition(transition, loginMutation).catch((error: unknown) => error);

        await vi.advanceTimersByTimeAsync(8_000);
        expect(await cleanupOutcome).toBeInstanceOf(TwitterAuthBlockedError);
        expect(await loginOutcome).toBeInstanceOf(TwitterAuthBlockedError);
        expect(loginMutation).not.toHaveBeenCalled();

        finishCleanup();
        await Promise.resolve();
        await Promise.resolve();
        vi.useRealTimers();

        const retryMutation = vi.fn();
        const retryTransition = beginTwitterAuthTransition();
        await runTwitterAuthTransition(retryTransition, retryMutation);
        expect(retryMutation).toHaveBeenCalledOnce();
    });

    test('an aborted login that ignores its signal cannot keep cleanup queued forever', async () => {
        vi.useFakeTimers();
        let finishLogin!: () => void;
        let cookie = 'signed-out';
        const transition = beginTwitterAuthTransition();
        const login = runTwitterAuthTransition(transition, async (signal) => {
            cookie = 'signed-in';
            await new Promise<void>((resolve) => {
                finishLogin = resolve;
            });
            signal.throwIfAborted();
            cookie = 'late-signed-in';
        });
        const loginOutcome = login.catch((error: unknown) => error);
        await Promise.resolve();
        await Promise.resolve();

        const cleanupMutation = vi.fn(async () => {
            cookie = 'signed-out';
        });
        const cleanup = runTwitterAuthCleanup(cleanupMutation);
        await vi.advanceTimersByTimeAsync(8_000);

        expect(await loginOutcome).toBeInstanceOf(TwitterAuthBlockedError);
        await cleanup;
        expect(cleanupMutation).toHaveBeenCalledOnce();
        expect(cookie).toBe('signed-out');

        const blockedTransition = beginTwitterAuthTransition();
        await expect(runTwitterAuthTransition(blockedTransition, vi.fn())).rejects.toBeInstanceOf(
            TwitterAuthBlockedError,
        );

        finishLogin();
        await Promise.resolve();
        await Promise.resolve();
        expect(cookie).toBe('signed-out');
        vi.useRealTimers();

        const retryMutation = vi.fn();
        const retryTransition = beginTwitterAuthTransition();
        await runTwitterAuthTransition(retryTransition, retryMutation);
        expect(retryMutation).toHaveBeenCalledOnce();
    });

    test('a follow-up has no deadline and can run auth mutations of its own', async () => {
        vi.useFakeTimers();
        const order: string[] = [];
        const transition = beginTwitterAuthTransition();
        await runTwitterAuthTransition(transition, async () => {
            order.push('login');
        });

        // Mirrors the X login: the user reads the conflict prompt for a while, then
        // Continue signs X out and restores the account with a new transition.
        const followUp = runTwitterAuthFollowUp(transition, async () => {
            await new Promise<void>((resolve) => setTimeout(resolve, 30_000));
            order.push('confirmed');
            await runTwitterAuthCleanup(async () => {
                order.push('cleanup');
            });
            const restore = beginTwitterAuthTransition();
            await runTwitterAuthTransition(restore, async () => {
                order.push('restore');
            });
        }).catch((error: unknown) => error);

        await vi.advanceTimersByTimeAsync(30_000);
        expect(await followUp).toBeInstanceOf(TwitterAuthTransitionSupersededError);
        expect(order).toEqual(['login', 'confirmed', 'cleanup', 'restore']);
        vi.useRealTimers();
    });

    test('a cleanup aborts a pending follow-up', async () => {
        const transition = beginTwitterAuthTransition();
        let followUpSignal!: AbortSignal;
        let finishFollowUp!: () => void;
        const followUp = runTwitterAuthFollowUp(transition, async (signal) => {
            followUpSignal = signal;
            await new Promise<void>((resolve) => {
                finishFollowUp = resolve;
            });
            signal.throwIfAborted();
        });
        const outcome = followUp.catch((error: unknown) => error);
        await vi.waitFor(() => expect(followUpSignal).toBeDefined());

        await runTwitterAuthCleanup(async () => undefined);
        expect(followUpSignal.aborted).toBe(true);

        finishFollowUp();
        expect(await outcome).toBeInstanceOf(TwitterAuthTransitionSupersededError);
    });

    test('a follow-up of a superseded transition does not start', async () => {
        const transition = beginTwitterAuthTransition();
        beginTwitterAuthTransition();
        const task = vi.fn();

        await expect(runTwitterAuthFollowUp(transition, task)).rejects.toBeInstanceOf(
            TwitterAuthTransitionSupersededError,
        );
        expect(task).not.toHaveBeenCalled();
    });
});
