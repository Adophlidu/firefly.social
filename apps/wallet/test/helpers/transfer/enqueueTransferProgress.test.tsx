/// @vitest-environment jsdom

import { i18n } from '@lingui/core';
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { closeSnackbar, enqueueLoadingMessage, isSnackbarOpen } from '#/helpers/enqueueMessage.js';
import { enqueueTransferProgress } from '#/helpers/transfer/enqueueTransferProgress.js';
import { store } from '#/store/index.js';
import { isPinCodeModalOpenAtom } from '#/store/pinCode.js';

vi.mock('#/helpers/enqueueMessage.js', () => ({
    closeSnackbar: vi.fn(),
    enqueueLoadingMessage: vi.fn(),
    isSnackbarOpen: vi.fn(() => false),
}));

const reactTestEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean };
let container: HTMLElement;
let root: Root;

/** Renders the message of the toast that was enqueued, the way the snackbar would. */
function renderToast() {
    const message = vi.mocked(enqueueLoadingMessage).mock.calls.at(-1)?.[0] as ReactElement;
    act(() => root.render(message));
}

beforeAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = true;
    i18n.loadAndActivate({ locale: 'en', messages: {} });
});

afterAll(() => {
    reactTestEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
});

beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
});

afterEach(() => {
    act(() => root.unmount());
    vi.clearAllMocks();
    vi.mocked(isSnackbarOpen).mockReturnValue(false);
    store.set(isPinCodeModalOpenAtom, false);
});

describe('enqueueTransferProgress', () => {
    it('opens one dismissible loading toast saying what the leg is waiting on', () => {
        enqueueTransferProgress('toast-a', 'withdraw', 'preparing');

        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(1);
        expect(vi.mocked(enqueueLoadingMessage).mock.calls[0]?.[1]).toEqual({ toastId: 'toast-a', dismissible: true });
        renderToast();
        expect(container.textContent).toBe('Preparing your withdrawal...');
    });

    it('rewrites the toast on screen for the next phase instead of opening another', () => {
        enqueueTransferProgress('toast-b', 'withdraw', 'preparing');
        renderToast();
        vi.mocked(isSnackbarOpen).mockReturnValue(true);

        act(() => enqueueTransferProgress('toast-b', 'withdraw', 'bridging'));
        expect(container.textContent).toBe('Waiting for the funds to arrive in your Firefly wallet...');
        act(() => enqueueTransferProgress('toast-b', 'deposit', 'preparing'));
        expect(container.textContent).toBe('Preparing your deposit...');

        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(1);
    });

    it('opens the toast again once it was closed or dismissed', () => {
        enqueueTransferProgress('toast-c', 'deposit', 'preparing');
        // `isSnackbarOpen` answers false: the toast is gone.
        enqueueTransferProgress('toast-c', 'deposit', 'confirming');

        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(2);
        renderToast();
        expect(container.textContent).toBe('Waiting for the transaction to confirm...');
    });

    it('opens the toast again when the provider dropped its card while the bridge still lists it', () => {
        enqueueTransferProgress('toast-e', 'withdraw', 'preparing');
        renderToast();
        vi.mocked(isSnackbarOpen).mockReturnValue(true);

        // Other toasts pushed the card out: its message unmounts, the bridge knows nothing.
        act(() => root.render(null));
        enqueueTransferProgress('toast-e', 'withdraw', 'bridging');

        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(2);
        renderToast();
        expect(container.textContent).toBe('Waiting for the funds to arrive in your Firefly wallet...');
    });

    it('does not open a second toast for a phase that arrives before the first one rendered', () => {
        enqueueTransferProgress('toast-f', 'deposit', 'preparing');
        vi.mocked(isSnackbarOpen).mockReturnValue(true);
        enqueueTransferProgress('toast-f', 'deposit', 'confirming');

        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(1);
        renderToast();
        expect(container.textContent).toBe('Waiting for the transaction to confirm...');
    });

    it('steps aside while the PIN modal is up and comes back with the phase after it', () => {
        enqueueTransferProgress('toast-g', 'withdraw', 'signing');
        renderToast();
        vi.mocked(isSnackbarOpen).mockReturnValue(true);

        act(() => store.set(isPinCodeModalOpenAtom, true));
        expect(closeSnackbar).toHaveBeenCalledWith('toast-g');
        act(() => root.render(null));
        vi.mocked(isSnackbarOpen).mockReturnValue(false);

        // A phase reported under the modal must not put the toast back over its navigation bar.
        enqueueTransferProgress('toast-g', 'withdraw', 'signing');
        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(1);

        // Closing the modal alone restores nothing: a cancelled PIN ends the transfer.
        act(() => store.set(isPinCodeModalOpenAtom, false));
        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(1);

        enqueueTransferProgress('toast-g', 'withdraw', 'submitting');
        expect(enqueueLoadingMessage).toHaveBeenCalledTimes(2);
        renderToast();
        expect(container.textContent).toBe('Submitting your withdrawal...');
    });

    it.each([
        ['deposit', 'preparing', 'Preparing your deposit...'],
        ['withdraw', 'signing', 'Confirm the signature request to continue...'],
        ['withdraw', 'submitting', 'Submitting your withdrawal...'],
        ['deposit', 'checking-delivery', 'Checking the amount that arrived...'],
        ['deposit', 'settling', 'Updating your balance...'],
        ['withdraw', 'bridging', 'Waiting for the funds to arrive in your Firefly wallet...'],
        ['direct', 'preparing', 'Preparing your transfer...'],
        ['direct', 'bridging', 'Waiting for the funds to arrive...'],
    ] as const)('%s %s reads "%s"', (leg, phase, text) => {
        enqueueTransferProgress('toast-d', leg, phase);
        renderToast();
        expect(container.textContent).toBe(text);
    });
});
