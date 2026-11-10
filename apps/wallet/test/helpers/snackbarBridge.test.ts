import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
    closeAllBridgedSnackbars,
    closeBridgedSnackbar,
    closeSnackbarByKey,
    enqueueBridgedSnackbar,
    hasBridgedSnackbar,
    resetSnackbarBridge,
    type SnackbarHandle,
    setSnackbarHandle,
} from '#/helpers/snackbarBridge.js';

function createHandle(): SnackbarHandle & { enqueueSnackbar: ReturnType<typeof vi.fn> } {
    let seed = 0;
    return {
        enqueueSnackbar: vi.fn(() => `key-${++seed}`),
        closeSnackbar: vi.fn(),
        closeAllSnackbars: vi.fn(),
    };
}

beforeEach(() => {
    resetSnackbarBridge();
});

afterEach(() => {
    vi.useRealTimers();
});

describe('snackbarBridge', () => {
    it('queues calls made before the provider mounts and replays them in order', () => {
        enqueueBridgedSnackbar('first');
        enqueueBridgedSnackbar('second');

        const handle = createHandle();
        expect(handle.enqueueSnackbar).not.toHaveBeenCalled();

        setSnackbarHandle(handle);

        expect(handle.enqueueSnackbar).toHaveBeenCalledTimes(2);
        expect(handle.enqueueSnackbar.mock.calls[0][0]).toBe('first');
        expect(handle.enqueueSnackbar.mock.calls[1][0]).toBe('second');
    });

    it('does not replay the queue twice', () => {
        enqueueBridgedSnackbar('only once');

        const handle = createHandle();
        setSnackbarHandle(handle);
        setSnackbarHandle(null);
        setSnackbarHandle(handle);

        expect(handle.enqueueSnackbar).toHaveBeenCalledTimes(1);
    });

    it('returns a generated toast id when the caller does not provide one', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);

        expect(enqueueBridgedSnackbar('a')).not.toBe(enqueueBridgedSnackbar('b'));
    });

    it('closes the previous snackbar before enqueueing another with the same toast id', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('loading', { toastId: 'swap' });
        expect(handle.closeSnackbar).not.toHaveBeenCalled();

        enqueueBridgedSnackbar('done', { toastId: 'swap' });
        expect(handle.closeSnackbar).toHaveBeenCalledWith('key-1');
        expect(handle.enqueueSnackbar).toHaveBeenCalledTimes(2);
    });

    it('closes a snackbar by its toast id and ignores unknown ids', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('loading', { toastId: 'swap' });
        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).toHaveBeenCalledWith('key-1');

        handle.closeSnackbar.mockClear();
        closeBridgedSnackbar('swap');
        closeBridgedSnackbar('never-opened');
        expect(handle.closeSnackbar).not.toHaveBeenCalled();
    });

    it('reports a named snackbar as open until it is closed, by id or by the user', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);
        expect(hasBridgedSnackbar('transfer')).toBe(false);

        enqueueBridgedSnackbar('loading', { toastId: 'transfer', autoHide: false });
        expect(hasBridgedSnackbar('transfer')).toBe(true);
        closeBridgedSnackbar('transfer');
        expect(hasBridgedSnackbar('transfer')).toBe(false);

        enqueueBridgedSnackbar('loading', { toastId: 'transfer', autoHide: false });
        closeSnackbarByKey('key-2');
        expect(hasBridgedSnackbar('transfer')).toBe(false);
    });

    it('closes a snackbar by its provider key and drops the mapping', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('loading', { toastId: 'swap' });
        closeSnackbarByKey('key-1');
        expect(handle.closeSnackbar).toHaveBeenCalledWith('key-1');

        handle.closeSnackbar.mockClear();
        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).not.toHaveBeenCalled();
    });

    it('does not track a snackbar the caller did not name', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);

        const id = enqueueBridgedSnackbar('anonymous');
        closeBridgedSnackbar(id);

        // Nothing was registered, so there is nothing to close and nothing left behind.
        expect(handle.closeSnackbar).not.toHaveBeenCalled();
    });

    it('forgets an auto-hiding toast id once the provider would have hidden it', () => {
        vi.useFakeTimers();
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('saved', { toastId: 'swap' });
        vi.advanceTimersByTime(4000);

        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).not.toHaveBeenCalled();
    });

    it('ages an auto-hiding toast id out on the caller-supplied duration', () => {
        vi.useFakeTimers();
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('saved', { toastId: 'swap', duration: 10_000 });

        vi.advanceTimersByTime(4000);
        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).toHaveBeenCalledWith('key-1');

        handle.closeSnackbar.mockClear();
        enqueueBridgedSnackbar('saved again', { toastId: 'swap', duration: 10_000 });
        vi.advanceTimersByTime(10_000);
        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).not.toHaveBeenCalled();
    });

    it('keeps a non-auto-hiding toast id until it is closed', () => {
        vi.useFakeTimers();
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('loading', { toastId: 'swap', autoHide: false });
        vi.advanceTimersByTime(60_000);

        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).toHaveBeenCalledWith('key-1');
    });

    it('drops the oldest pre-mount calls once the replay queue is full', () => {
        for (let i = 0; i < 60; i += 1) enqueueBridgedSnackbar(`msg-${i}`);

        const handle = createHandle();
        setSnackbarHandle(handle);

        // 50 is the cap; the ten oldest calls fall off the front.
        expect(handle.enqueueSnackbar).toHaveBeenCalledTimes(50);
        expect(handle.enqueueSnackbar.mock.calls[0][0]).toBe('msg-10');
        expect(handle.enqueueSnackbar.mock.calls[49][0]).toBe('msg-59');
    });

    it('closes every snackbar and forgets the tracked toast ids', () => {
        const handle = createHandle();
        setSnackbarHandle(handle);

        enqueueBridgedSnackbar('loading', { toastId: 'swap' });
        closeAllBridgedSnackbars();
        expect(handle.closeAllSnackbars).toHaveBeenCalledTimes(1);

        closeBridgedSnackbar('swap');
        expect(handle.closeSnackbar).not.toHaveBeenCalled();
    });
});
