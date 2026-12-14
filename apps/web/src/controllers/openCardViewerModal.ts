import { dispatchModalEvent } from '#/controllers/dispatchModalEvent.js';
import type { CardViewerModalOpenProps } from '#/modals/CardViewerModal/refs.js';

/** Opens the full-screen card viewer with the magnifier. */
export function openCardViewerModal(props: CardViewerModalOpenProps) {
    dispatchModalEvent('card-viewer-modal', 'open', props);
}

export function closeCardViewerModal() {
    dispatchModalEvent('card-viewer-modal', 'close', undefined);
}
