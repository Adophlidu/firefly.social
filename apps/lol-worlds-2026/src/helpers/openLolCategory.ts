import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { getFireflyWebOrigin } from '#/configs/campaign.js';
import { LOL_CATEGORY_PATH } from '#/constants/lolConfig.js';

/**
 * Opens the League of Legends prediction category (Climb / Keep climbing):
 *  - native Firefly app → OPEN_URL with the web lol-category URL. The
 *    `/polymarket/home?tab=` deeplink can only select a top-level tab and
 *    esports defaults to its first child ("live"), so on native we open the
 *    web page — unmatched URLs fall back to the app's in-app web view, the
 *    same mechanism the bet page uses.
 *  - firefly.social iframe embed → NAVIGATE (stays in shell)
 *  - standalone browser → new tab
 */
export async function openLolCategory(): Promise<void> {
    const url = `${getFireflyWebOrigin()}${LOL_CATEGORY_PATH}`;

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, { url });
        return;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, {
            path: LOL_CATEGORY_PATH,
        });
        return;
    }

    window.open(url, '_blank', 'noopener,noreferrer');
}
