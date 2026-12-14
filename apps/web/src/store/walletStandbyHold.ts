import type { WalletBusyData } from '@dimensiondev/iframe-bridge';

import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';

/** The holds the wallet iframe opened and has not released yet, in order. */
const holds: Array<() => void> = [];

/**
 * A `WALLET_BUSY` notify from the wallet iframe: `busy: true` counts as a request the host waits on
 * (see `FireflyWallet`'s standby reload), `busy: false` releases the latest one.
 */
export function applyWalletBusy(data: WalletBusyData) {
    if (data.busy) {
        holds.push(useFireflyWalletStore.getState().beginRequest());
        return;
    }
    holds.pop()?.();
}

/** The iframe booted afresh (or was reloaded): whatever it held before is gone with it. */
export function clearWalletStandbyHolds() {
    while (holds.length) holds.pop()?.();
}
