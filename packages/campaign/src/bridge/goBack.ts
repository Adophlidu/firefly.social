import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { isEmbedded } from '#/bridge/isEmbedded.js';
import { requestNativeBridge } from '#/bridge/requestNativeBridge.js';

function canHostGoBack(host: Window) {
    return 'navigation' in host ? host.navigation.canGoBack : true;
}

/**
 * Leaves the campaign page:
 *  - Firefly app → the previous native screen
 *  - firefly.social embed → the host's previous page, or its home when the event link was opened directly
 *  - standalone browser → the previous page
 */
export async function goBack(): Promise<void> {
    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.BACK, {}).catch(() => window.history.back());
        return;
    }

    if (isEmbedded()) {
        try {
            // Same-origin through the rewrite, so the host's history is reachable.
            if (canHostGoBack(window.parent)) {
                window.parent.history.back();
                return;
            }
        } catch {
            window.history.back();
            return;
        }
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path: '/' });
        return;
    }

    window.history.back();
}
