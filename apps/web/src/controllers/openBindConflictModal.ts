import { dispatchModalEvent, openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';
import type { BindConflictModalCloseProps, BindConflictModalOpenProps } from '#/modals/BindConflictModal/refs.js';

export function openBindConflictModal(props: BindConflictModalOpenProps) {
    dispatchModalEvent('bind-conflict-modal', 'open', props);
}

export function closeBindConflictModal(result: BindConflictModalCloseProps) {
    dispatchModalEvent('bind-conflict-modal', 'close', result);
}

export function openAndWaitForCloseBindConflictModal(props: BindConflictModalOpenProps) {
    return openAndWaitForCloseModalEvent('bind-conflict-modal', props) as Promise<BindConflictModalCloseProps>;
}
