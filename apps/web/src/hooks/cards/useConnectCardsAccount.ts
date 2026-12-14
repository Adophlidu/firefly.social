import { useCallback } from 'react';

import { getRenaissErrorMessage } from '#/helpers/cards/getRenaissErrorMessage.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { useEnsureRenaissAccount } from '#/hooks/cards/useEnsureRenaissAccount.js';
import { PinCodeCancelledError } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';

/**
 * The `Connect` step (the rip button and the header Deposit button while signed in without a
 * Cards account): creates the account on its own, with the payment PIN the wallet asks for, so the
 * first rip or deposit is just that. A dismissed PIN prompt is not an error; any other failure
 * toasts the Renaiss message. `connect` resolves `true` once the account is ready.
 */
export function useConnectCardsAccount() {
    const { ensureAccount, isPending } = useEnsureRenaissAccount();

    const connect = useCallback(async () => {
        try {
            await ensureAccount();
            return true;
        } catch (error) {
            if (!(error instanceof PinCodeCancelledError)) {
                enqueueErrorMessage(getRenaissErrorMessage(error), { error });
            }
            return false;
        }
    }, [ensureAccount]);

    return { connect, isConnecting: isPending };
}
