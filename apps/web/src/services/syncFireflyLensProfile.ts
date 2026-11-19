import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { FireflyApiError } from '@dimensiondev/utils/error';

import { FetchError } from '#/constants/error.js';
import { updateLensAccountName } from '#/providers/firefly/lens-account/updateLensAccountName.js';
import { useFireflyLensProfileStore } from '#/store/useProfileStore/useFireflyLensProfileStore.js';

/** Backend message when the Firefly account has no Lens account bound yet. */
const MISSING_LENS_ACCOUNT_MESSAGE = 'Missing lens account';

function isMissingLensAccountError(error: unknown) {
    if (error instanceof FetchError) return error.errorMessage === MISSING_LENS_ACCOUNT_MESSAGE;
    if (error instanceof FireflyApiError) return error.message === MISSING_LENS_ACCOUNT_MESSAGE;
    return false;
}

interface SyncFireflyLensProfileOptions {
    displayName: string;
    /** The new avatar URL; omitted when the avatar did not change. */
    avatar?: string;
}

/**
 * Copy an edited Firefly profile (nickname, avatar) to the Firefly Social Account,
 * the Lens account the backend created for this Firefly account (see CONTEXT.md).
 * `PUT /v3/user/profile` only updates the Firefly account, so the Lens metadata is
 * updated separately, as the Android app does.
 *
 * Always calls the backend, which looks the Lens account up itself and signs with
 * the user's Privy wallet; the local store may be empty even when the account
 * exists. A user without one gets "Missing lens account", which is expected.
 *
 * Fire-and-forget: the Lens update is an on-chain transaction, so the caller does
 * not wait for it, and a failure is only reported, never shown to the user.
 */
export function syncFireflyLensProfile({ displayName, avatar }: SyncFireflyLensProfileOptions) {
    void (async () => {
        try {
            await updateLensAccountName({ name: displayName, avatar });
            // The backend returns once the transaction is indexed, so the refetch
            // picks up the new metadata. A no-op when the store has no account.
            await useFireflyLensProfileStore.getState().refreshCurrentAccount(false);
        } catch (error) {
            if (isMissingLensAccountError(error)) return;
            captureException(ExceptionId.RUNTIME_ERROR, error, { handler: 'syncFireflyLensProfile' });
        }
    })();
}
