import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';
import type { GachaResultModalCloseResult, GachaResultModalOpenProps } from '#/modals/GachaResultModal/refs.js';

/** Shows the pulled cards; resolves `ripAgain` when the user chose to pull again from the buyback success modal. */
export async function openAndWaitForCloseGachaResultModal(
    props: GachaResultModalOpenProps,
): Promise<GachaResultModalCloseResult> {
    const result = (await openAndWaitForCloseModalEvent('gacha-result-modal', props)) as
        | GachaResultModalCloseResult
        | null
        | undefined;
    return { action: result?.action ?? 'done' };
}

export function closeGachaResultModal(result?: GachaResultModalCloseResult) {
    dispatchModalEvent('gacha-result-modal', 'close', result);
}
