import { ensureRenaissAccount } from '@dimensiondev/renaiss/ensureRenaissAccount';
import {
    isRenaissAccountAt,
    type RenaissAccountStage,
    toRenaissAccountOrNull,
} from '@dimensiondev/renaiss/renaissAccountStage';
import type { RenaissAccount } from '@dimensiondev/renaiss/types';
import { FireflyApiError } from '@dimensiondev/utils/error';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { CARDS_QUERY_KEYS } from '#/constants/cards.js';
import { isPinCodeRequiredError } from '#/helpers/cards/getRenaissErrorMessage.js';
import { createRenaissAccount } from '#/providers/firefly/cards/createRenaissAccount.js';
import { getRenaissAccount } from '#/providers/firefly/cards/getRenaissAccount.js';
import { PinCodeCancelledError } from '#/providers/firefly/cards/requestWalletPinCodeHash.js';
import { withWalletPinCode } from '#/providers/firefly/cards/withWalletPinCode.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';

export type EnsureRenaissAccountStatus = 'idle' | 'creating' | 'polling' | 'ready' | 'error';

export interface EnsureRenaissAccountOptions {
    /** `ready` (default) for a pull; `deposit` resolves once the hosted EOA exists, enough for a deposit. */
    until?: RenaissAccountStage;
}

/** Another createAccount for this user is still running. */
const ACCOUNT_IN_PROGRESS_CODE = 2700;
/** Legacy "no account yet" codes (2699: no custodial key, 2704: no account row); `GET account` answers code 0 today. */
const ACCOUNT_NOT_CREATED_YET_CODES = new Set([2699, 2704]);

/**
 * A `GET account` error the poll waits through: 2700, the legacy 2699/2704, and anything that is not
 * a Firefly API error (network failure, request timeout).
 */
function isInProgressError(error: unknown) {
    if (!(error instanceof FireflyApiError) || !error.code) return true;
    return error.code === ACCOUNT_IN_PROGRESS_CODE || ACCOUNT_NOT_CREATED_YET_CODES.has(error.code);
}

/**
 * Makes sure the Renaiss account has reached a stage: `ready` (default) before a pull, or `deposit`
 * (the hosted EOA exists, the approvals may still be pending) before a deposit. Resolves the cached
 * account when it already has; otherwise calls createAccount (with the payment PIN hash the wallet
 * answers with, when the user has one; it answers `pending` while the backend sets the account up)
 * and polls `GET account` every 1.5 s. createAccount is called again (it resumes) when the account
 * is still `none` 30 s after an attempt or stayed `pending` for 3 minutes (see
 * `ensureRenaissAccount`); the run gives up after 5 minutes with `RenaissAccountTimeoutError`, a
 * dismissed PIN prompt rejects at once, and calling `ensureAccount` again starts over. Every account
 * it sees with an address is written into the `useRenaissAccount` cache.
 */
export function useEnsureRenaissAccount() {
    const queryClient = useQueryClient();
    const [status, setStatus] = useState<EnsureRenaissAccountStatus>('idle');

    const mutation = useMutation({
        mutationFn: async (options: EnsureRenaissAccountOptions | void): Promise<RenaissAccount> => {
            const until = options?.until ?? 'ready';
            const profileId = useFireflyProfileStore.getState().currentProfileSession?.profileId;
            const queryKey = CARDS_QUERY_KEYS.account(profileId);

            const cached = queryClient.getQueryData<RenaissAccount | null>(queryKey);
            if (cached && isRenaissAccountAt(cached, until)) {
                setStatus('ready');
                return cached;
            }

            const account = await ensureRenaissAccount({
                createAccount: () => withWalletPinCode((privyCodeHash) => createRenaissAccount(privyCodeHash)),
                getAccount: () => getRenaissAccount(),
                until,
                onStatus: setStatus,
                onAccount: (seen) => {
                    const known = toRenaissAccountOrNull(seen);
                    if (known) queryClient.setQueryData(queryKey, known);
                },
                isInProgressError,
                // A dismissed prompt, or a PIN the wallet could not supply (2653 twice), ends the run.
                isAbortError: (error) => error instanceof PinCodeCancelledError || isPinCodeRequiredError(error),
            });
            setStatus('ready');
            return account;
        },
        onError: () => setStatus('error'),
    });

    const { mutateAsync, reset: resetMutation } = mutation;
    const reset = useCallback(() => {
        resetMutation();
        setStatus('idle');
    }, [resetMutation]);

    return {
        ensureAccount: mutateAsync,
        status,
        error: mutation.error,
        isPending: mutation.isPending,
        reset,
    };
}
