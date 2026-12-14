import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';
import type { CardsDisclaimerModalCloseResult } from '#/modals/CardsDisclaimerModal/refs.js';

/** Resolves `true` when the user acknowledges the Legal Disclaimer, `false` when they dismiss it. */
export async function openCardsDisclaimerModal(): Promise<boolean> {
    const result = (await openAndWaitForCloseModalEvent('cards-disclaimer-modal')) as CardsDisclaimerModalCloseResult;
    return result === true;
}

export function closeCardsDisclaimerModal(result?: CardsDisclaimerModalCloseResult) {
    dispatchModalEvent('cards-disclaimer-modal', 'close', result);
}
