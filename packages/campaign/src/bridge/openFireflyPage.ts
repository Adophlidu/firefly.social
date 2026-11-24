import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { nativeBridgeProvider, SupportedMethod } from '@dimensiondev/native-bridge';

import { isEmbedded } from '#/bridge/isEmbedded.js';
import { requestNativeBridge } from '#/bridge/requestNativeBridge.js';

/** Native deeplinks always target production; the apps intercept firefly.social URLs. */
const FIREFLY_APP_LINK_ORIGIN = 'https://firefly.social';

export interface OpenFireflyPageOptions {
    /** Path the native app opens instead of `path`, when its deeplink differs from the web route. */
    nativePath?: string;
}

/**
 * Opens a firefly.social page from a campaign:
 *  - Firefly app → `OPEN_URL` with the production URL (`nativePath` when given)
 *  - firefly.social embed → `NAVIGATE`, staying in the host shell
 *  - standalone browser → a new tab on `getWebOrigin()`, so staging QA stays on staging
 */
export function createOpenFireflyPage(getWebOrigin: () => string) {
    return async function openFireflyPage(path: string, { nativePath = path }: OpenFireflyPageOptions = {}) {
        if (nativeBridgeProvider.supported) {
            await requestNativeBridge(SupportedMethod.OPEN_URL, { url: `${FIREFLY_APP_LINK_ORIGIN}${nativePath}` });
            return;
        }

        if (isEmbedded()) {
            await iframeBridgeProvider.request(IframeBridgeMethod.NAVIGATE, { path });
            return;
        }

        window.open(`${getWebOrigin()}${path}`, '_blank', 'noopener,noreferrer');
    };
}

/**
 * Opens the host's Firefly Wallet panel at a wallet route (no `/wallet-iframe` prefix). Only the
 * firefly.social embed has one: the native app has no wallet deeplink, so callers branch first.
 */
export async function openFireflyWallet(path: string): Promise<void> {
    if (!iframeBridgeProvider.supported) throw new Error('BRIDGE_NOT_SUPPORTED');
    await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_NAVIGATE, {
        path,
        // The wallet iframe may mount on this click; the host drops the path until it authorizes.
        waitForAuthorization: true,
    });
}
