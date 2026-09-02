import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';
import type { TipsModalCloseProps, TipsModalOpenProps } from '#/modals/TipsModal/refs.js';

export function openTipsModal(props: TipsModalOpenProps) {
    dispatchModalEvent('tips-modal', 'open', props);
}

/**
 * Opens the tips modal and resolves once it closes — however it closes (sent, dismissed, failed).
 * Callers that need the tip itself still read it from `onSuccess`; this only tells them the user
 * is done with the modal. Used by the DM iframe bridge, which must answer its RPC either way.
 */
export function openAndWaitForCloseTipsModal(props: TipsModalOpenProps) {
    return openAndWaitForCloseModalEvent('tips-modal', props) as Promise<TipsModalCloseProps>;
}

export function closeTipsModal() {
    dispatchModalEvent('tips-modal', 'close', undefined);
}
