import { describe, expect, test, vi } from 'vitest';

import { createModalEventDispatcher } from './createModalEventDispatcher.js';

function createFakeDocument() {
    const target = new EventTarget();
    return {
        dispatchEvent: (event: Event) => target.dispatchEvent(event),
        addEventListener: target.addEventListener.bind(target),
        removeEventListener: target.removeEventListener.bind(target),
    } as unknown as Document;
}

describe('createModalEventDispatcher', () => {
    test('returns true-path when a listener prevents default', () => {
        const document = createFakeDocument();
        const opened: unknown[] = [];
        document.addEventListener('ff:login-modal', (event) => {
            event.preventDefault();
            const { detail } = event as CustomEvent<{ props: unknown }>;
            opened.push(detail.props);
        });

        const { dispatch } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => document,
        });

        dispatch('login-modal', 'open', { source: 'x' });
        expect(opened).toEqual([{ source: 'x' }]);
    });

    test('retries after ensureHost until the modal handles the event', async () => {
        vi.useFakeTimers();
        const document = createFakeDocument();
        let mounted = false;

        const { dispatch } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => document,
            retryInterval: 10,
            retryAttempts: 5,
            ensureHost: () =>
                Promise.resolve().then(() => {
                    document.addEventListener('ff:compose-modal', (event) => {
                        event.preventDefault();
                        mounted = true;
                    });
                }),
        });

        dispatch('compose-modal', 'open', {});
        expect(mounted).toBe(false);

        await vi.runAllTimersAsync();
        expect(mounted).toBe(true);
        vi.useRealTimers();
    });

    test('delivers exactly one open to a host that mounts several retries late', async () => {
        vi.useFakeTimers();
        const document = createFakeDocument();
        const opens: unknown[] = [];
        const onHandled = vi.fn();
        let attempts = 0;
        let close: ((props: unknown) => void) | undefined;

        // Counts every dispatch, including the ones that reach no mounted modal.
        let dispatched = 0;
        document.addEventListener('ff:tips-modal', () => {
            dispatched += 1;
        });

        const { openAndWaitForClose } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => document,
            retryInterval: 10,
            retryAttempts: 60,
            onHandled,
            // The real host mounts asynchronously, so the first few re-dispatches still
            // find no listener. Every one of them carries the same detail object.
            ensureHost: () =>
                Promise.resolve().then(() => {
                    document.addEventListener('ff:tips-modal', (event) => {
                        if (++attempts < 3) return; // not mounted yet: leave the event unhandled
                        event.preventDefault();
                        const { detail } = event as CustomEvent<{ props: unknown; resolve?: (v: unknown) => void }>;
                        opens.push(detail.props);
                        close = detail.resolve;
                    });
                }),
        });

        const pending = openAndWaitForClose('tips-modal', { id: 'peer' });
        await vi.runAllTimersAsync();

        // The retry chain stops at the first handled dispatch: re-running `onOpen` would
        // re-mount the modal's own subtree on top of the dialog it just opened.
        expect(opens).toEqual([{ id: 'peer' }]);
        expect(attempts).toBe(3);

        // `onHandled` marks the dialog's actual mount, so it fires once — on the retry that
        // landed, and on none of the unhandled dispatches that preceded it.
        expect(dispatched).toBe(4);
        expect(onHandled.mock.calls).toEqual([['tips-modal', 'openAndWaitForClose']]);

        close?.({ sent: false });
        await expect(pending).resolves.toEqual({ sent: false });
        vi.useRealTimers();
    });

    test('onHandled reports the action, and stays silent while nothing handles the event', () => {
        const document = createFakeDocument();
        const onHandled = vi.fn();
        document.addEventListener('ff:login-modal', (event) => {
            event.preventDefault();
        });

        const { dispatch } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => document,
            onHandled,
        });

        dispatch('login-modal', 'open', {});
        dispatch('login-modal', 'close', undefined);
        // No listener, no host to mount: nothing to report.
        dispatch('confirm-modal', 'open', {});

        expect(onHandled.mock.calls).toEqual([
            ['login-modal', 'open'],
            ['login-modal', 'close'],
        ]);
    });

    test('rejects openAndWaitForClose when the modal never mounts', async () => {
        vi.useFakeTimers();
        const warn = vi.fn();
        const { openAndWaitForClose } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => createFakeDocument(),
            retryInterval: 10,
            retryAttempts: 2,
            ensureHost: () => Promise.resolve(),
            warn,
        });

        const pending = openAndWaitForClose('missing-modal');
        const expectation = expect(pending).rejects.toThrow('Modal missing-modal never mounted.');
        await vi.runAllTimersAsync();
        await expectation;
        expect(warn).toHaveBeenCalledWith(
            '[dispatchModalEvent]: missing-modal never mounted; dropping the pending open.',
        );
        vi.useRealTimers();
    });

    test('does not ensureHost for close on an unmounted modal', () => {
        const ensureHost = vi.fn();
        const { dispatch } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => createFakeDocument(),
            ensureHost,
        });

        dispatch('login-modal', 'close', undefined);
        expect(ensureHost).not.toHaveBeenCalled();
    });

    test('onDispatch runs for every action', () => {
        const onDispatch = vi.fn();
        const { dispatch } = createModalEventDispatcher({
            eventPrefix: 'ff',
            getDocument: () => createFakeDocument(),
            onDispatch,
        });

        dispatch('login-modal', 'open', {});
        dispatch('login-modal', 'close', undefined);
        expect(onDispatch).toHaveBeenCalledWith('login-modal', 'open');
        expect(onDispatch).toHaveBeenCalledWith('login-modal', 'close');
    });
});
