import type { SnackbarKey } from '@dimensiondev/ui/Snackbar';

import { PermissionSnackbar } from '#/components/PermissionSnackbar.js';
import { closeSnackbar, openSnackbar } from '#/controllers/openSnackbar.js';

function resolvePermissionMessageKey(rejected: boolean) {
    return `notification-${rejected ? 'denied' : 'granted'}`;
}

export function enqueuePermissionMessage(rejected: boolean, onEnable?: () => void) {
    openSnackbar({
        message: `Notification permission - ${rejected ? 'Denied' : 'Granted'}`,
        options: {
            key: resolvePermissionMessageKey(rejected),
            autoHide: false,
            preventDuplicate: true,
            content: (key: SnackbarKey) => <PermissionSnackbar id={key} rejected={rejected} onEnable={onEnable} />,
        },
    });
}

/** Takes the notification prompt down, e.g. one queued on another page before /signup. */
export function dismissPermissionMessage() {
    closeSnackbar({ key: resolvePermissionMessageKey(false) });
    closeSnackbar({ key: resolvePermissionMessageKey(true) });
}
