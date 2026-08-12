import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';

export async function closeFireflyWallet() {
    if (!isRunningInIframe()) return false;
    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_CLOSE, {});
    return true;
}
