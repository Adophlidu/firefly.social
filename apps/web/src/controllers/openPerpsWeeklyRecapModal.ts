import { dispatchModalEvent } from '#/controllers/dispatchModalEvent.js';
import type { PerpsWeeklyRecapModalOpenProps } from '#/modals/PerpsWeeklyRecapModal/refs.js';

export function openPerpsWeeklyRecapModal(props: PerpsWeeklyRecapModalOpenProps) {
    dispatchModalEvent('perps-weekly-recap-modal', 'open', props);
}
