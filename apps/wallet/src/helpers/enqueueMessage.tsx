import type { SnackbarKey, SnackbarMessage } from '@dimensiondev/ui/Snackbar';
import type { ReactNode } from 'react';

import { WalletSnackbar, type WalletSnackbarAction, type WalletSnackbarVariant } from '#/components/WalletSnackbar.js';
import {
    closeAllBridgedSnackbars,
    closeBridgedSnackbar,
    closeSnackbarByKey,
    enqueueBridgedSnackbar,
    hasBridgedSnackbar,
} from '#/helpers/snackbarBridge.js';

export interface EnqueueMessageOptions {
    /** Reuse a snackbar slot: enqueueing with the same id replaces the previous snackbar. */
    toastId?: string;
    description?: ReactNode;
    action?: WalletSnackbarAction;
    duration?: number;
}

interface EnqueueLoadingMessageOptions extends EnqueueMessageOptions {
    /** Renders a close button inside the card. */
    dismissible?: boolean;
}

function enqueueMessage(
    variant: WalletSnackbarVariant,
    message: SnackbarMessage,
    options: EnqueueLoadingMessageOptions = {},
): string {
    const { toastId, duration, description, action, dismissible } = options;

    return enqueueBridgedSnackbar(message, {
        toastId,
        duration,
        // Loading snackbars stay until the caller replaces or closes them.
        autoHide: variant !== 'loading',
        content: (key: SnackbarKey, content?: SnackbarMessage) => (
            <WalletSnackbar
                variant={variant}
                message={content}
                description={description}
                action={action}
                dismissible={dismissible}
                onDismiss={() => closeSnackbarByKey(key)}
            />
        ),
    });
}

export function enqueueSuccessMessage(message: SnackbarMessage, options?: EnqueueMessageOptions): string {
    return enqueueMessage('success', message, options);
}

export function enqueueErrorMessage(message: SnackbarMessage, options?: EnqueueMessageOptions): string {
    return enqueueMessage('error', message, options);
}

export function enqueueWarningMessage(message: SnackbarMessage, options?: EnqueueMessageOptions): string {
    return enqueueMessage('warning', message, options);
}

export function enqueueLoadingMessage(message: SnackbarMessage, options?: EnqueueLoadingMessageOptions): string {
    return enqueueMessage('loading', message, options);
}

export function isSnackbarOpen(toastId: string): boolean {
    return hasBridgedSnackbar(toastId);
}

export function closeSnackbar(toastId: string): void {
    closeBridgedSnackbar(toastId);
}

export function closeAllSnackbars(): void {
    closeAllBridgedSnackbars();
}
