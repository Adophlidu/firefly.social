import { isPinCodeRequiredError } from '#/helpers/cards/getRenaissErrorMessage.js';
import { requestWalletPinCodeHash } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';

/**
 * Runs a hosted EOA submission (a pull or a buyback) with the payment PIN hash the Firefly wallet
 * answers with (`undefined` when the user needs none). The web counterpart of the wallet's
 * `withPinCodeCheck`: when the backend still refuses the submission for lacking a PIN (2653),
 * the wallet is asked once more with the requirement forced, and the submission is run again
 * with that hash. The callback must therefore be safe to run twice; a pull re-prepares so the
 * second attempt carries a fresh nonce.
 */
export async function withWalletPinCode<T>(
    submit: (privyCodeHash?: string) => Promise<T>,
    options?: {
        /** Called before each request to the wallet, so a caller can clear whatever would cover its panel. */
        onRequest?: () => void;
    },
): Promise<T> {
    options?.onRequest?.();
    const hash = await requestWalletPinCodeHash();
    try {
        return await submit(hash ?? undefined);
    } catch (error) {
        if (!isPinCodeRequiredError(error)) throw error;
        options?.onRequest?.();
        const forced = await requestWalletPinCodeHash({ forceRequired: true });
        if (!forced) throw error;
        return submit(forced);
    }
}
