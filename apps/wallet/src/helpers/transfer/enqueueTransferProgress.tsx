import { t } from '@lingui/core/macro';
import { useEffect, useSyncExternalStore } from 'react';

import { closeSnackbar, enqueueLoadingMessage, isSnackbarOpen } from '#/helpers/enqueueMessage.js';
import type { TransferLegKind, TransferPhase } from '#/helpers/transfer/progress.js';
import { store } from '#/store/index.js';
import { isPinCodeModalOpenAtom } from '#/store/pinCode.js';

function resolveMessage(leg: TransferLegKind, phase: TransferPhase): string {
    switch (phase) {
        case 'preparing':
            if (leg === 'direct') return t`Preparing your transfer...`;
            return leg === 'withdraw' ? t`Preparing your withdrawal...` : t`Preparing your deposit...`;
        case 'signing':
            return t`Confirm the signature request to continue...`;
        case 'submitting':
            return t`Submitting your withdrawal...`;
        case 'bridging':
            // A direct leg delivers to the other account, not to the Firefly wallet.
            return leg === 'direct'
                ? t`Waiting for the funds to arrive...`
                : t`Waiting for the funds to arrive in your Firefly wallet...`;
        case 'checking-delivery':
            return t`Checking the amount that arrived...`;
        case 'confirming':
            return t`Waiting for the transaction to confirm...`;
        case 'settling':
            return t`Updating your balance...`;
    }
}

// The text of each progress toast lives outside the snackbar, so a new phase rewrites the toast
// that is already on screen instead of closing it and sliding in another.
const messages = new Map<string, string>();
const listeners = new Set<() => void>();
// Toasts whose message is rendered, and those enqueued but not rendered yet. The snackbar provider
// drops its oldest card past `maxSnack` without telling anyone, so "open" by the bridge's books is
// not enough: a toast that lost its card has to be opened again.
const mounted = new Map<string, number>();
const awaitingMount = new Set<string>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

function TransferProgressMessage({ toastId }: { toastId: string }) {
    useEffect(() => {
        awaitingMount.delete(toastId);
        mounted.set(toastId, (mounted.get(toastId) ?? 0) + 1);
        return () => {
            mounted.set(toastId, (mounted.get(toastId) ?? 1) - 1);
        };
    }, [toastId]);

    return useSyncExternalStore(
        subscribe,
        () => messages.get(toastId) ?? '',
        () => messages.get(toastId) ?? '',
    );
}

function isOnScreen(toastId: string) {
    return isSnackbarOpen(toastId) && (awaitingMount.has(toastId) || (mounted.get(toastId) ?? 0) > 0);
}

// The toast sits at the top of the wallet, exactly over the navigation bar of the full-screen PIN
// modal. While the modal asks for the PIN the toast steps aside; the phase that follows the PIN
// brings it back. It is not restored when the modal closes: a cancelled PIN ends the transfer.
let watchesPinCodeModal = false;
function watchPinCodeModal() {
    if (watchesPinCodeModal) return;
    watchesPinCodeModal = true;
    store.sub(isPinCodeModalOpenAtom, () => {
        if (!store.get(isPinCodeModalOpenAtom)) return;
        for (const toastId of messages.keys()) closeSnackbar(toastId);
    });
}

/** The Transfer page's loading toast: one line saying what the running leg is waiting on. */
export function enqueueTransferProgress(toastId: string, leg: TransferLegKind, phase: TransferPhase): void {
    watchPinCodeModal();
    messages.set(toastId, resolveMessage(leg, phase));
    for (const listener of listeners) listener();
    if (store.get(isPinCodeModalOpenAtom)) return;

    // Closed by a finished leg, dismissed by the user or pushed out by other toasts: the next phase
    // brings it back.
    if (isOnScreen(toastId)) return;
    awaitingMount.add(toastId);
    enqueueLoadingMessage(<TransferProgressMessage toastId={toastId} />, { toastId, dismissible: true });
}
