import { createModalEventDispatcher } from '@dimensiondev/singleton-modal/createModalEventDispatcher';
import { bom } from '@dimensiondev/utils/bom';

import { EVENT_MODAL } from '#/constants/event.js';
import { activateAppModals } from '#/controllers/activateAppModals.js';
import { activateComposeModal } from '#/controllers/activateComposeModal.js';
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
    | 'bind-conflict-modal'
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
    | 'add-custom-erc20-modal'
    | 'card-viewer-modal'
    | 'cards-disclaimer-modal'
    | 'gacha-result-modal'
    | 'gacha-buyback-success-modal'
    | 'perps-weekly-recap-modal';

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
    'card-viewer-modal',
    'cards-disclaimer-modal',
    'collect-post-modal',
    'confirm-leaving-modal',
    'create-firefly-account-guide-modal',
    'edit-cross-at-modal',
    'edit-firefly-profile-modal',
    'edit-profile-modal',
    'frame-viewer-modal',
    'gacha-buyback-success-modal',
    'gacha-result-modal',
    'perps-weekly-recap-modal',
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
 * The composer lives in its own deferred host (`modals/ComposeModals.tsx`).
 */
const COMPOSE_MODALS: ReadonlySet<keyof ModalEvents> = new Set<keyof ModalEvents>(['compose-modal']);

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
    if (COMPOSE_MODALS.has(name)) tasks.push(activateComposeModal());
    if (WALLET_STACK_MODALS.has(name)) tasks.push(activateWalletStack());
    return tasks.length ? Promise.all(tasks) : null;
}

/**
 * Hands focus back to the host document at the moment a dialog opens over an iframe.
 *
 * headless-ui's outside-click detection counts "the window lost focus while `activeElement` is an
 * iframe" as a click outside the dialog. On `/messages` everything under a host modal *is* the DM
 * iframe, so focus left inside it can dismiss the modal on the next window blur without the user
 * touching anything — the tips modal and the media preview both open with a live `onClose` there.
 *
 * It runs on the handled dispatch rather than at the call site because the deferred cluster can
 * mount seconds later; blurring earlier leaves the whole gap for focus to return to the iframe.
 * The tradeoff: the iframe loses its caret as the dialog covers it, and every real dismissal
 * (close button, Escape, backdrop) is untouched.
 */
function releaseIframeFocus() {
    // Matched on `tagName` rather than `instanceof`: this module is reachable from the RSC layer,
    // where the DOM constructors are not globals.
    const active = bom.document?.activeElement;
    if (active?.tagName === 'IFRAME') (active as HTMLIFrameElement).blur();
}

const dispatcher = createModalEventDispatcher<keyof ModalEvents>({
    eventPrefix: EVENT_MODAL,
    getDocument: () => bom.document,
    ensureHost: ensureModalHost,
    onDispatch: (name) => {
        if (WALLET_FLOW_MODALS.has(name)) void activateWalletStack();
    },
    onHandled: (_, action) => {
        // Opens only: on close, focus belongs back inside whatever the dialog covered.
        if (action === 'open' || action === 'openAndWaitForClose') releaseIframeFocus();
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
