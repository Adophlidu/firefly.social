import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { getFireflyWebOrigin } from '#/constants/fireflyApiUrl.js';
import { requestNativeBridge } from '#/helpers/requestNativeBridge.js';

const BET_WITHDRAW_PATH = '/bet/withdraw';

/**
 * Opens the wallet's Polymarket withdraw page. Contest funds stay in the
 * user's own Polymarket account, so withdrawing is the regular flow:
 *  - native Firefly app → OPEN_URL deeplink to the wallet-iframe document
 *  - firefly.social iframe embed → FIREFLY_WALLET_NAVIGATE (stays in shell)
 */
export async function openBetWithdraw(): Promise<void> {
    if (nativeBridgeProvider.supported) {
        await requestNativeBridge(SupportedMethod.OPEN_URL, {
            url: `${getFireflyWebOrigin()}/wallet-iframe${BET_WITHDRAW_PATH}`,
        });
        return;
    }

    if (!iframeBridgeProvider.supported) {
        throw new Error('BRIDGE_NOT_SUPPORTED');
    }

    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
        path: BET_WITHDRAW_PATH,
    });
}
