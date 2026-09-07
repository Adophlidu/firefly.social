import { afterEach, describe, expect, test, vi } from 'vitest';

import {
    PROFILE_PAGE_DATA_DEADLINE_MS,
    SERVER_PAGE_DATA_DEADLINE_MS,
    withDeadline,
    withServerDeadline,
} from '#/helpers/withDeadline.js';

// `isServer` is true in the node test environment; the getter lets tests flip it.
const isServerFlag = { value: true };

vi.mock('@tanstack/react-query', () => ({
    get isServer() {
        return isServerFlag.value;
    },
}));

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('withDeadline', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    test('resolves with the value when the load finishes before the deadline', async () => {
        const result = await withDeadline(() => Promise.resolve(42), 1_000);

        expect(result).toEqual({ done: true, value: 42 });
    });

    test('resolves as missed when the deadline elapses first', async () => {
        const result = await withDeadline(() => sleep(500).then(() => 42), 20);

        expect(result).toEqual({ done: false });
    });

    test('hands the load an abort signal that trips at the deadline', async () => {
        let signal: AbortSignal | undefined;
        const result = await withDeadline((received: AbortSignal) => {
            signal = received;
            return sleep(50).then(() => 'late');
        }, 20);

        expect(result).toEqual({ done: false });
        expect(signal?.aborted).toBe(true);
    });

    test('keeps the load running in the background and observes its eventual settlement', async () => {
        let settled: unknown;
        const load = () =>
            sleep(20)
                .then(() => 'late')
                .then((value) => {
                    settled = value;
                    return value;
                });

        const result = await withDeadline(load, 5);
        expect(result).toEqual({ done: false });

        // The abandoned promise is not aborted — give it time to settle.
        await sleep(40);
        expect(settled).toBe('late');
    });

    test('propagates a rejection that happens before the deadline', async () => {
        await expect(withDeadline(() => Promise.reject(new Error('boom')), 1_000)).rejects.toThrow('boom');
    });

    test('clears the deadline timer when the load settles early', async () => {
        const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

        await withDeadline(() => Promise.resolve('done'), 1_000);

        expect(clearTimeoutSpy).toHaveBeenCalledOnce();
    });

    test('rejects promptly when the parent request is cancelled', async () => {
        const controller = new AbortController();
        let loadSignal: AbortSignal | undefined;
        const result = withDeadline(
            (signal) => {
                loadSignal = signal;
                return new Promise(() => undefined);
            },
            1_000,
            controller.signal,
        );

        controller.abort();

        await expect(result).rejects.toMatchObject({ name: 'AbortError' });
        expect(loadSignal?.aborted).toBe(true);
    });

    test('does not leave an unhandled rejection when the load fails after the deadline', async () => {
        const onUnhandled = vi.fn();
        const onUnhandledRejection = (event: PromiseRejectionEvent) => {
            event.preventDefault();
            onUnhandled();
        };
        process.on('unhandledRejection', onUnhandledRejection);
        try {
            const result = await withDeadline(() => sleep(20).then(() => Promise.reject(new Error('late boom'))), 5);
            expect(result).toEqual({ done: false });

            await sleep(60);
            expect(onUnhandled).not.toHaveBeenCalled();
        } finally {
            process.off('unhandledRejection', onUnhandledRejection);
        }
    });

    test('exposes a 2s server page-data deadline constant', () => {
        expect(SERVER_PAGE_DATA_DEADLINE_MS).toBe(2_000);
    });
});

describe('withServerDeadline', () => {
    afterEach(() => {
        isServerFlag.value = true;
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    test('on the server, caps the load with the page-data deadline', async () => {
        const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
        isServerFlag.value = true;

        const result = await withServerDeadline(() => Promise.resolve('value'));

        expect(result).toEqual({ done: true, value: 'value' });
        expect(timeoutSpy).toHaveBeenCalledWith(expect.any(Function), SERVER_PAGE_DATA_DEADLINE_MS);
    });

    test('lets a profile load complete after 2s but before its 5s deadline', async () => {
        vi.useFakeTimers();
        const result = withServerDeadline(() => sleep(4_000).then(() => 'profile'), PROFILE_PAGE_DATA_DEADLINE_MS);
        const settled = vi.fn();
        void result.then(settled);

        await vi.advanceTimersByTimeAsync(2_000);
        expect(settled).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(2_000);
        await expect(result).resolves.toEqual({ done: true, value: 'profile' });
    });

    test('hands a still-pending profile back to the caller at 5s', async () => {
        vi.useFakeTimers();
        const result = withServerDeadline(() => new Promise(() => undefined), PROFILE_PAGE_DATA_DEADLINE_MS);
        const settled = vi.fn();
        void result.then(settled);

        await vi.advanceTimersByTimeAsync(4_999);
        expect(settled).not.toHaveBeenCalled();
        await vi.advanceTimersByTimeAsync(1);
        await expect(result).resolves.toEqual({ done: false });
    });

    test('on the client, awaits the load without installing a deadline', async () => {
        const timeoutSpy = vi.spyOn(globalThis, 'setTimeout');
        isServerFlag.value = false;

        const result = await withServerDeadline(() => Promise.resolve('value'));

        expect(result).toEqual({ done: true, value: 'value' });
        expect(timeoutSpy).not.toHaveBeenCalled();
    });
});
