import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { getFireflyWebOrigin } from '#/constants/fireflyApiUrl.js';
import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

/**
 * Wallet deep-link path (relative to the wallet router basepath, no `/wallet-iframe`
 * prefix) that opens the in-app wallet on the predict account home, where the user's
 * positions are listed. Same target the web app uses for "open the predict wallet"
 * (PREDICT_WALLET_PATH = '/bet').
 */
const PREDICT_ACCOUNT_PATH = '/bet';

/**
 * Opens the in-app wallet (bottom-right panel) on the predict account home.
 * Mirrors the deep-link flow proven by PolymarketRewardNotificationItem /
 * OpenOrderItem.
 */
export async function openPredictionAccount(): Promise<void> {
    if (!nativeBridgeProvider.supported && !iframeBridgeProvider.supported) {
        throw new Error('BRIDGE_NOT_SUPPORTED');
    }

    if (nativeBridgeProvider.supported) {
        // Native has no wallet deep-link bridge method, so open the wallet document
        // URL as a best-effort fallback.
        // TODO: confirm with the native team whether the Firefly app intercepts the
        // wallet-iframe URL and routes into the wallet screen.
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: `${getFireflyWebOrigin()}/wallet-iframe${PREDICT_ACCOUNT_PATH}`,
        });
        return;
    }

    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
        path: PREDICT_ACCOUNT_PATH,
    });
}
