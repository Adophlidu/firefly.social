import { createModalEventDispatcher } from '@dimensiondev/singleton-modal/createModalEventDispatcher';
import { bom } from '@dimensiondev/utils/bom';

import { EVENT_MODAL } from '#/constants/event.js';
import { activateAppModals } from '#/controllers/activateAppModals.js';
import { activateWalletStack } from '#/controllers/activateWalletStack.js';
import { logger } from '#/libs/Logger.js';

interface ModalEventPayload {
    open?: unknown;
    close?: unknown;
    abort?: Error;
}

type ModalName =
    | 'compose-modal'
    | 'login-modal'
    | 'preview-media-modal'
    | 'wallet-connect-modal'
    | 'confirm-modal'
    | 'confirm-leaving-modal'
    | 'post-restriction-modal'
    | 'password-modal'
    | 'image-editor-modal'
    | 'download-mobile-app-modal'
    | 'confirm-firefly-modal'
    | 'frame-viewer-modal'
    | 'edit-firefly-profile-modal'
    | 'sign-in-with-firefly-app-modal'
    | 'red-packet-modal'
    | 'snackbar'
    | 'tips-modal'
    | 'schedule-post-modal'
    | 'my-wallets-modal'
    | 'logout-modal'
    | 'edit-cross-at-modal'
    | 'disconnect-firefly-account-modal'
    | 'create-firefly-account-guide-modal'
    | 'add-lens-manager-modal'
    | 'draggable-popover'
    | 'verified-address-modal'
    | 'token-selector-modal'
    | 'signup-modal'
    | 'sign-in-to-firefly-app-modal'
    | 'share-image-modal'
    | 'recovery-phrase-modal'
    | 'edit-profile-modal'
    | 'confirm-sync-session-modal'
    | 'collect-post-modal'
    | 'add-wallet-modal'
    | 'add-custom-erc20-modal';

export type ModalEvents = Record<ModalName, ModalEventPayload>;

/**
 * Modals living in the deferred `WalletModals` cluster (mounted once the wallet
 * stack is active).
 */
const WALLET_STACK_MODALS: ReadonlySet<keyof ModalEvents> = new Set<keyof ModalEvents>([
    'wallet-connect-modal',
    'my-wallets-modal',
]);

/**
 * Modals living in the deferred `AppModals` cluster (mounted on first open).
 * Keep in sync with `modals/AppModals.tsx`.
 */
const APP_MODALS: ReadonlySet<keyof ModalEvents> = new Set<keyof ModalEvents>([
    'add-custom-erc20-modal',
    'add-wallet-modal',
    'collect-post-modal',
    'compose-modal',
    'confirm-leaving-modal',
    'create-firefly-account-guide-modal',
    'edit-cross-at-modal',
    'edit-firefly-profile-modal',
    'edit-profile-modal',
    'frame-viewer-modal',
    'preview-media-modal',
    'post-restriction-modal',
    'recovery-phrase-modal',
    'red-packet-modal',
    'schedule-post-modal',
    'share-image-modal',
    'tips-modal',
    'token-selector-modal',
    'verified-address-modal',
]);

/**
 * Wallet-flow modals: opening them means a wallet interaction is starting, so
 * warm the wallet stack in parallel (non-blocking) even when the modal itself
 * lives in a different (or an already mounted) cluster.
 */
const WALLET_FLOW_MODALS: ReadonlySet<keyof ModalEvents> = new Set<keyof ModalEvents>([
    'add-custom-erc20-modal',
    'add-wallet-modal',
    'collect-post-modal',
    'compose-modal',
    'frame-viewer-modal',
    'login-modal',
    'recovery-phrase-modal',
    'red-packet-modal',
    'tips-modal',
    'token-selector-modal',
    'verified-address-modal',
]);

/**
 * Ensure the deferred cluster hosting the modal is mounted; resolves once the
 * activation preloads finish. Returns null when the modal is not deferred.
 */
function ensureModalHost(name: keyof ModalEvents): Promise<unknown> | null {
    const tasks: Array<Promise<void>> = [];
    if (APP_MODALS.has(name)) tasks.push(activateAppModals());
    if (WALLET_STACK_MODALS.has(name)) tasks.push(activateWalletStack());
    return tasks.length ? Promise.all(tasks) : null;
}

const dispatcher = createModalEventDispatcher<keyof ModalEvents>({
    eventPrefix: EVENT_MODAL,
    getDocument: () => bom.document,
    ensureHost: ensureModalHost,
    onDispatch: (name) => {
        if (WALLET_FLOW_MODALS.has(name)) void activateWalletStack();
    },
    warn: (message) => logger.warn(message),
});

export function dispatchModalEvent<K extends keyof ModalEvents>(
    name: K,
    action: 'open' | 'close',
    payload: unknown,
    init?: Omit<CustomEventInit, 'detail'>,
): void {
    dispatcher.dispatch(name, action, payload, init);
}

export function openAndWaitForCloseModalEvent<K extends keyof ModalEvents>(
    name: K,
    payload?: unknown,
): Promise<unknown> {
    return dispatcher.openAndWaitForClose(name, payload);
}
