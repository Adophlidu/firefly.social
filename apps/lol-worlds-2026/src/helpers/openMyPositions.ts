import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { isEmbedded } from '#/helpers/isEmbedded.js';
import { openPolymarketProfileDetail } from '#/helpers/openPolymarketEvent.js';
import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

const FIREFLY_ORIGIN = 'https://firefly.social';

/** Wallet-iframe route (no `/wallet-iframe` prefix) for the predict positions page. */
const PREDICTIONS_WALLET_PATH = '/bet';

/**
 * Opens the signed-in user's positions:
 *  - native Firefly app → wallet address page with the prediction tab
 *    (`/bets/<address>` is the deep link both native apps intercept)
 *  - firefly.social iframe embed → opens the Firefly Wallet on the
 *    predictions page
 *  - standalone browser → web prediction profile in a new tab
 */
export async function openMyPositions(address: string): Promise<void> {
    const trimmed = address.trim();
    if (!trimmed) throw new Error('PROFILE_ADDRESS_REQUIRED');

    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: `${FIREFLY_ORIGIN}/bets/${encodeURIComponent(trimmed)}`,
        });
        return;
    }

    if (isEmbedded()) {
        // The host opens the wallet panel and forwards the path to the wallet
        // iframe; waiting for its authorization matters when it just mounted.
        await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
            path: PREDICTIONS_WALLET_PATH,
            waitForAuthorization: true,
        });
        return;
    }

    await openPolymarketProfileDetail(trimmed);
}
