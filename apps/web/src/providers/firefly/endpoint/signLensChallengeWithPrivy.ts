import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { IframeBridgeMethod, iframeBridgeProvider } from '@dimensiondev/iframe-bridge';
import { delay } from '@dimensiondev/utils/delay';
import { resolveFireflyResponseData } from '@dimensiondev/utils/resolveFireflyResponseData';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import urlcat from 'urlcat';
import { toHex } from 'viem';
import { lens } from 'viem/chains';

import { FetchError, FireflyUnauthorizedError } from '#/constants/error.js';
import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { ensureCreatedFireflyWallet } from '#/helpers/ensureCreatedFireflyWallet.js';
import { getFireflyErrorCode } from '#/helpers/getFireflyErrorCode.js';
import { SessionTransitionSupersededError } from '#/providers/base/SessionHolder.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import type { LensSignResponse, PrivySignMessageResponse } from '#/providers/types/Firefly.js';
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

/**
 * Signs only Lens login challenges, without a PIN. The backend rejects anything else
 * (error 2730), including challenges whose SIWE domain is not a production Firefly host.
 */
async function signWithLensEndpoint(message: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v2/lens_account/personal-sign');
    const response = await fireflySessionHolder.fetchWithSession<LensSignResponse>(url, {
        method: 'POST',
        body: JSON.stringify({ message }),
    });
    return resolveFireflyResponseData(response).signature;
}

/**
 * Transitional: signs any message, until the backend puts it behind the PIN check. Covers
 * environments where the Lens endpoint is not deployed yet.
 */
async function signWithPrivyEndpoint(message: string) {
    const url = urlcat(settings.FIREFLY_ROOT_URL, '/v1/privy/eth/personal-sign');
    const response = await fireflySessionHolder.fetchWithSession<PrivySignMessageResponse>(url, {
        method: 'POST',
        body: JSON.stringify({ message, encoding: 'utf-8' }),
    });
    return resolveFireflyResponseData(response).signature;
}

/**
 * Signs a Lens login challenge with the user's Privy EVM wallet: silently through the backend
 * when it can, otherwise in the Firefly wallet, which asks for the PIN.
 */
export async function signLensChallengeWithPrivy(message: string) {
    try {
        return await signWithLensEndpoint(message);
    } catch (lensError) {
        // The Firefly session ended or changed mid-login: no other signer may sign for it.
        if (lensError instanceof SessionTransitionSupersededError || lensError instanceof FireflyUnauthorizedError) {
            throw lensError;
        }
        // A refusal means silent re-login stops working once the Privy endpoint asks for the PIN;
        // report it while that endpoint still covers for it. A 404 is a backend without the endpoint.
        if (!(lensError instanceof FetchError && lensError.status === 404)) {
            captureException(ExceptionId.RUNTIME_ERROR, lensError, {
                handler: 'signLensChallengeWithPrivy',
                op: 'lensEndpoint',
                code: getFireflyErrorCode(lensError) ?? 'none',
            });
        }

        const signature =
            (await runInSafeAsync(() => signWithPrivyEndpoint(message))) ??
            (await runInSafeAsync(() => Promise.race([signMessageWithNativePrivy(message), delay(1000 * 30)]), {
                onError: (error) =>
                    captureException(ExceptionId.RUNTIME_ERROR, error, {
                        handler: 'signLensChallengeWithPrivy',
                        op: 'nativePrivyFallback',
                    }),
            }));
        if (signature) return signature;

        throw lensError;
    }
}
