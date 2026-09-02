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
