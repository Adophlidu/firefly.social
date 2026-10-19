import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { LOL_CATEGORY_PATH } from '#/constants/lolConfig.js';
import { isEmbedded } from '#/helpers/isEmbedded.js';
import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

// Native Firefly app — deeplink; the app routes to its native esports page.
const LOL_CATEGORY_NATIVE_URL = 'https://firefly.social/polymarket/home?tab=esports';
// Standalone web (browser) — open the LoL category page in a new tab.
const LOL_CATEGORY_WEB_URL = `https://staging.firefly.social${LOL_CATEGORY_PATH}`;

/**
 * Opens the League of Legends prediction category (Climb / Keep climbing):
 *  - native Firefly app → OPEN_URL deeplink to the native esports page
 *  - firefly.social iframe embed → NAVIGATE (stays in shell)
 *  - standalone browser → new tab
 */
export async function openLolCategory(): Promise<void> {
    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: LOL_CATEGORY_NATIVE_URL,
        });
        return;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
            path: LOL_CATEGORY_PATH,
        });
        return;
    }

    window.open(LOL_CATEGORY_WEB_URL, '_blank', 'noopener,noreferrer');
}
