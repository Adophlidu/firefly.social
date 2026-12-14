import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';
import type {
    GachaBuybackSuccessModalCloseResult,
    GachaBuybackSuccessModalOpenProps,
} from '#/modals/GachaBuybackSuccessModal/refs.js';

export async function openAndWaitForCloseGachaBuybackSuccessModal(
    props: GachaBuybackSuccessModalOpenProps,
): Promise<GachaBuybackSuccessModalCloseResult> {
    const result = (await openAndWaitForCloseModalEvent('gacha-buyback-success-modal', props)) as
        | GachaBuybackSuccessModalCloseResult
        | null
        | undefined;
    return { action: result?.action ?? 'done' };
}

export function closeGachaBuybackSuccessModal(result?: GachaBuybackSuccessModalCloseResult) {
    dispatchModalEvent('gacha-buyback-success-modal', 'close', result);
}
