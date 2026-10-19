import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

const FIREFLY_ORIGIN = 'https://firefly.social';

/**
 * Wallet deep-link path (relative to the wallet router basepath, no `/wallet-iframe`
 * prefix) that opens the in-app wallet at History → Trading Activities, where reward
 * records are listed. Mirrors the PolymarketRewardNotificationItem deep-link flow.
 */
export const WALLET_TRADING_ACTIVITIES_PATH = '/bet/history?tab=trading-activities';

/**
 * Full document URL of the wallet Trading Activities screen. Used as a best-effort
 * fallback for native (no wallet deep-link bridge method exists) and standalone
 * (non-embedded) contexts.
 */
export const WALLET_TRADING_ACTIVITIES_URL = `${FIREFLY_ORIGIN}/wallet-iframe${WALLET_TRADING_ACTIVITIES_PATH}`;

/**
 * Opens the in-app wallet (bottom-right panel) at Prediction > History > Trading
 * Activities, where reward records are listed. Mirrors the deep-link flow proven by
 * PolymarketRewardNotificationItem / OpenOrderItem.
 */
export async function openPredictionAccount(): Promise<void> {
    if (!nativeBridgeProvider.supported && !iframeBridgeProvider.supported) {
        throw new Error('BRIDGE_NOT_SUPPORTED');
    }

    if (nativeBridgeProvider.supported) {
        // Native has no wallet deep-link bridge method, so open the wallet history
        // document URL as a best-effort fallback.
        // TODO: confirm with the native team whether the Firefly app intercepts the
        // wallet-iframe URL and routes into the wallet history screen.
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: WALLET_TRADING_ACTIVITIES_URL,
        });
        return;
    }

    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
        path: WALLET_TRADING_ACTIVITIES_PATH,
    });
}
