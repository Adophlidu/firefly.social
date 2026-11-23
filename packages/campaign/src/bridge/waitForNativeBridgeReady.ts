import { nativeBridgeProvider, SupportedEvent } from '@dimensiondev/native-bridge';
import { bom } from '@dimensiondev/utils/bom';
import { delay } from '@dimensiondev/utils/delay';

const IOS_USER_AGENT_RE = /(iPhone|iPod|iPad)/i;

let pendingBridgeReadyPromise: Promise<void> | null = null;
let observedBridgeReadyEvent = false;

export function isIOSNativeBridge() {
    return nativeBridgeProvider.supported && IOS_USER_AGENT_RE.test(bom.navigator?.userAgent ?? '');
}

/** The iOS host drops bridge calls made before the WebView finished loading; wait for it (bounded). */
export async function waitForNativeBridgeReady(duration = 1500): Promise<void> {
    if (!isIOSNativeBridge() || observedBridgeReadyEvent) return;
    if (pendingBridgeReadyPromise) return pendingBridgeReadyPromise;

    pendingBridgeReadyPromise = new Promise<void>((resolve) => {
        let settled = false;
        const cleanup = nativeBridgeProvider.on(SupportedEvent.WEBVIEW_DID_FINISH_LOAD, () => {
            if (settled) return;
            settled = true;
            observedBridgeReadyEvent = true;
            cleanup();
            resolve();
        });

        delay(duration).then(() => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve();
        });
    }).finally(() => {
        pendingBridgeReadyPromise = null;
    });

    return pendingBridgeReadyPromise;
}
