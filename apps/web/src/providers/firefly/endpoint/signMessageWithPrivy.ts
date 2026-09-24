import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { delay } from '@dimensiondev/utils/delay';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import urlcat from 'urlcat';
import { toHex } from 'viem';
import { lens } from 'viem/chains';

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { PrivySignMessageResponse } from '#/providers/types/Firefly.js';
import { settings } from '#/settings/index.js';
import { withWalletPanelRequestScope } from '#/store/walletPanelRequestScope.js';

async function signMessageWithNativePrivy(message: string) {
    const wallet = await ensureCreatedFireflyWallet();
    if (!wallet) throw new Error('Failed to ensure Firefly wallet');

    // Close the panel the signing review opened once the request settles.
    return withWalletPanelRequestScope(() =>
        iframeBridgeProvider.request(
            IframeBridgeMethod.FIREFLY_WALLET_SIGN_MESSAGE,
            {
                chainId: toHex(lens.id),
                address: wallet.address,
                message,
            },
            { targetIframeId: FIREFLY_WALLET_IFRAME_ID },
        ),
    );
}

export async function signMessageWithPrivy(message: string, encoding = 'utf-8') {
    try {
        const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/privy/eth/personal-sign');
        const response = await fireflySessionHolder.fetchWithSession<PrivySignMessageResponse>(url, {
            method: 'POST',
            body: JSON.stringify({
                message,
                encoding,
            }),
        });

        return resolveFireflyResponseData(response);
    } catch (error) {
        const signature = await runInSafeAsync(
            () => Promise.race([signMessageWithNativePrivy(message), delay(1000 * 30)]),
            {
                onError: (error) =>
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'signMessageWithPrivy',
                        op: 'nativePrivyFallback',
                    }),
            },
        );
        if (signature) {
            return { signature, encoding };
        }

        throw error;
    }
}
