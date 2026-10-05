import { openAndWaitForCloseModalEvent } from '#/controllers/dispatchModalEvent.js';

export function openAndWaitForCloseMyWalletsModal() {
    return openAndWaitForCloseModalEvent('my-wallets-modal', undefined) as Promise<void>;
}
