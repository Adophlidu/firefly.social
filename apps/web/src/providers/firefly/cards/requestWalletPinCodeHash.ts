import { IframeBridgeMethod, iframeBridgeProvider, type PinCodeHashResult } from '@dimensiondev/iframe-bridge';
import { UserRejectionError } from '@dimensiondev/utils/error';

import { FIREFLY_WALLET_IFRAME_ID } from '#/constants/fireflyWallet.js';
import { useFireflyWalletStore } from '#/store/useFireflyWalletStore.js';
import { subscribeToWalletPanelDismiss, withWalletPanelRequestScope } from '#/store/walletPanelRequestScope.js';

/** The prompt waits on a person typing a PIN (or creating one), so the bridge timeout is generous. */
const PIN_CODE_REQUEST_TIMEOUT_MS = 10 * 60 * 1000;

export class PinCodeCancelledError extends UserRejectionError {
    override name = 'PinCodeCancelledError';

    constructor() {
        super('Pin code entry was cancelled');
    }
}

/**
 * The payment PIN hash (MD5) for a hosted EOA submission the web sends itself (a pull or a buyback),
 * asked of the Firefly wallet iframe, which owns the PIN feature flag, the status and the prompt.
 * `null` when there is nothing to send: the PIN feature is off, the user has no PIN, or the wallet
 * iframe has not announced itself yet (a request to it would hang until the bridge timeout). The
 * wallet expands its panel for the prompt; the panel closes again when the request settles, and
 * collapsing it meanwhile cancels the request like closing the prompt does. The request is counted
 * in the wallet store, which holds the iframe's standby reload off while it is pending.
 * Throws {@link PinCodeCancelledError} when the user dismisses the prompt.
 */
export async function requestWalletPinCodeHash({ forceRequired = false } = {}): Promise<string | null> {
    if (!useFireflyWalletStore.getState().isAuthorized) return null;

    const endRequest = useFireflyWalletStore.getState().beginRequest();
    try {
        const result = await withWalletPanelRequestScope(({ wasOpen }) => {
            let rejectOnDismiss: ((error: Error) => void) | undefined;
            // A panel the user had open stays theirs to collapse; one the prompt opens is the prompt.
            const unsubscribe = wasOpen
                ? undefined
                : subscribeToWalletPanelDismiss(() => rejectOnDismiss?.(new PinCodeCancelledError()));
            return new Promise<PinCodeHashResult>((resolve, reject) => {
                rejectOnDismiss = reject;
                iframeBridgeProvider
                    .request(
                        IframeBridgeMethod.FIREFLY_WALLET_REQUEST_PIN_CODE_HASH,
                        { forceRequired },
                        { targetIframeId: FIREFLY_WALLET_IFRAME_ID, timeoutMs: PIN_CODE_REQUEST_TIMEOUT_MS },
                    )
                    .then(resolve, reject);
            }).finally(() => unsubscribe?.());
        });
        if (result.hash) return result.hash;
        if (result.reason === 'cancelled') throw new PinCodeCancelledError();
        return null;
    } finally {
        endRequest();
    }
}
