import { isEmbedded } from '@dimensiondev/campaign/bridge/isEmbedded';
import { requestNativeBridge } from '@dimensiondev/campaign/bridge/requestNativeBridge';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { getFireflyWebOrigin } from '#/configs/campaign.js';
import { CS2_CATEGORY_PATH, CS2_NATIVE_CATEGORY_URL } from '#/constants/cs2Config.js';

/**
 * View Games opens the CS2 prediction sub-category:
 *  - native app → the native esports tab. Neither app can deeplink to a
 *    sub-category yet, and the web path only opens a Safari sheet on iOS.
 *  - firefly.social embed → NAVIGATE (stays in the shell)
 *  - standalone browser → new tab
 */
export async function openCs2Games(): Promise<void> {
    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, { url: CS2_NATIVE_CATEGORY_URL });
        return;
    }

    if (isEmbedded()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path: CS2_CATEGORY_PATH });
        return;
    }

    window.open(`${getFireflyWebOrigin()}${CS2_CATEGORY_PATH}`, '_blank', 'noopener,noreferrer');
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

/** Wallet route listing reward records: Prediction → History → Trading Activities. */
const WALLET_TRADING_ACTIVITIES_PATH = '/bet/history?tab=trading-activities';

/**
 * Opens the in-app wallet at the trading history, where reward payouts are listed.
 * Only the web embed can do this; the native app has no wallet deeplink.
 */
export async function openRewardHistory(): Promise<void> {
    if (!iframeBridgeProvider.supported) throw new Error('BRIDGE_NOT_SUPPORTED');
    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
        path: WALLET_TRADING_ACTIVITIES_PATH,
        // The wallet iframe may mount on this click; the host drops the path until it authorizes.
        waitForAuthorization: true,
    });
}
