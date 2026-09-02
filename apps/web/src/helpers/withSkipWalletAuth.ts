import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';

export async function withSkipWalletAuth<T>(fn: () => Promise<T>): Promise<T> {
    try {
        iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH,
            { skip: true },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        );

        return await fn();
    } finally {
        iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_SKIP_WALLET_AUTH,
            { skip: false },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        );
    }
}
