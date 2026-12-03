import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

// A minimal zustand-shaped store: vi.hoisted runs before imports, so zustand itself is not available here.
const { useGlobalState } = vi.hoisted(() => {
    type State = { isSyncingMetrics: boolean };
    let state: State = { isSyncingMetrics: false };
    const listeners = new Set<(state: State) => void>();
    return {
        useGlobalState: {
            getState: () => state,
            setState(next: State) {
                state = next;
                listeners.forEach((listener) => listener(state));
            },
            subscribe(listener: (state: State) => void) {
                listeners.add(listener);
                return () => listeners.delete(listener);
            },
        },
    };
});

vi.mock('#/store/useGlobalStore.js', () => ({ useGlobalState }));

import { trackUserPrompt } from '#/services/userPrompts.js';
import { waitForMetricsSynced } from '#/services/waitForMetricsSynced.js';

describe('waitForMetricsSynced', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        useGlobalState.setState({ isSyncingMetrics: false });
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    test('resolves at once when no sync is running', async () => {
        await expect(waitForMetricsSynced()).resolves.toBeUndefined();
    });

    test('resolves when the running sync releases the flag', async () => {
        useGlobalState.setState({ isSyncingMetrics: true });
        let settled = false;
        const task = waitForMetricsSynced().then(() => {
            settled = true;
        });

        await vi.advanceTimersByTimeAsync(1000);
        expect(settled).toBe(false);

        useGlobalState.setState({ isSyncingMetrics: false });
        await task;
        expect(settled).toBe(true);
    });

    test('gives up after the timeout so a stuck sync cannot strand the caller', async () => {
        useGlobalState.setState({ isSyncingMetrics: true });
        let settled = false;
        const task = waitForMetricsSynced(500).then(() => {
            settled = true;
        });

        await vi.advanceTimersByTimeAsync(499);
        expect(settled).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        await task;
        expect(settled).toBe(true);
    });

    test('stops the clock while the sync waits on the user, and restarts it when they answer', async () => {
        useGlobalState.setState({ isSyncingMetrics: true });
        let settled = false;
        const task = waitForMetricsSynced(500).then(() => {
            settled = true;
        });

        let answer: (value: boolean) => void = () => {};
        void trackUserPrompt(
            new Promise<boolean>((resolve) => {
                answer = resolve;
            }),
        );

        // far past the timeout with the prompt still open
        await vi.advanceTimersByTimeAsync(5000);
        expect(settled).toBe(false);

        answer(true);
        await vi.advanceTimersByTimeAsync(499);
        expect(settled).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        await task;
        expect(settled).toBe(true);
    });

    test('gives the sync a full timeout after a prompt that closed before the first deadline', async () => {
        useGlobalState.setState({ isSyncingMetrics: true });
        let settled = false;
        const task = waitForMetricsSynced(500).then(() => {
            settled = true;
        });

        let answer: (value: boolean) => void = () => {};
        void trackUserPrompt(
            new Promise<boolean>((resolve) => {
                answer = resolve;
            }),
        );
        await vi.advanceTimersByTimeAsync(400);
        answer(true);

        await vi.advanceTimersByTimeAsync(499);
        expect(settled).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        await task;
        expect(settled).toBe(true);
    });

    test('still resolves as soon as the sync finishes while a prompt is open', async () => {
        useGlobalState.setState({ isSyncingMetrics: true });
        const task = waitForMetricsSynced(500);
        let answer: (value: boolean) => void = () => {};
        void trackUserPrompt(
            new Promise<boolean>((resolve) => {
                answer = resolve;
            }),
        );

        await vi.advanceTimersByTimeAsync(1000);
        useGlobalState.setState({ isSyncingMetrics: false });
        await expect(task).resolves.toBeUndefined();

        // close it so no open prompt leaks into another test through the module state
        answer(false);
    });
});
