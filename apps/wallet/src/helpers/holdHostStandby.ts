import {
    IframeBridgeMethod,
    iframeBridgeProvider,
    WALLET_BUSY_EVENT,
    type WalletBusyData,
} from '@dimensiondev/iframe-bridge';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';

function notifyBusy(data: WalletBusyData) {
    void iframeBridgeProvider
        .request(IframeBridgeMethod.FIREFLY_WALLET_NOTIFY, { type: WALLET_BUSY_EVENT, data })
        .catch(() => {
            // An old host that does not know the event: it keeps its own reload rules.
        });
}

/**
 * Keeps the host page from reloading the wallet iframe while a flow the wallet runs on its own
 * (the payment PIN prompt, a Cards transfer being settled) is in progress: the host's standby
 * reload after a long time in the background would otherwise cut it short. Returns the release
 * function, which must run once the flow ended; releasing twice is a no-op. Outside the host
 * iframe there is nothing to hold.
 */
export function holdHostStandby(reason: WalletBusyData['reason']): () => void {
    if (!isRunningInIframe()) return () => {};
    notifyBusy({ busy: true, reason });
    let released = false;
    return () => {
        if (released) return;
        released = true;
        notifyBusy({ busy: false, reason });
    };
}
