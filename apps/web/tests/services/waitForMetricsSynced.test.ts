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
});
