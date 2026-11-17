import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { CS2_NATIVE_CATEGORY_PATH, CS2_WEB_CATEGORY_PATH } from '#/constants/cs2Config.js';
import { getFireflyWebOrigin } from '#/constants/fireflyApiUrl.js';
import { isEmbedded } from '#/helpers/isEmbedded.js';
import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

/**
 * View Games: the esports category in the native app, the CS2 sub-category on
 * web. Native opens the web URL, which the app routes to its own screen.
 */
export async function openCs2Games(): Promise<void> {
    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: `https://firefly.social${CS2_NATIVE_CATEGORY_PATH}`,
        });
        return;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path: CS2_WEB_CATEGORY_PATH });
        return;
    }

    window.open(`${getFireflyWebOrigin()}${CS2_WEB_CATEGORY_PATH}`, '_blank', 'noopener,noreferrer');
}

/** Goes back out of the event page, to the native screen or the host's previous route. */
export function goBack() {
    if (nativeBridgeProvider.supported) {
        void requestNativeBridge(SupportedMethod.BACK, {}).catch(() => window.history.back());
        return;
    }
    try {
        // Same-origin through the rewrite, so the host's history is reachable.
        window.parent.history.back();
    } catch {
        window.history.back();
    }
}
