import { STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/wallet';
import { captureException, ExceptionId } from '@dimensiondev/exception-tracker';
import { IframeBridgeMethod, iframeBridgeProvider, type PinCodeHashResult } from '@dimensiondev/iframe-bridge';
import { Md5 } from '@dimensiondev/md5';
import { FireflyApiError, UserRejectionError } from '@dimensiondev/utils/error';
import { isRunningInIframe } from '@dimensiondev/utils/isRunningInIframe';
import { runInSafeAsync } from '@dimensiondev/utils/runInSafe';
import { t } from '@lingui/core/macro';

import { queryClient } from '#/configs/queryClient.js';
import { FIREFLY_API_ERROR_CODES } from '#/constants/error.js';
import { PinCodeWorkflow } from '#/constants/pinCode.js';
import { holdHostStandby } from '#/helpers/holdHostStandby.js';
import { isPinCodeSkipActive } from '#/helpers/pinCodeSkipScope.js';
import { type PinCodeStatus, resolvePinCodeStatus } from '#/helpers/resolvePinCodeStatus.js';
import { runPinCodeWorkflow } from '#/helpers/runPinCodeWorkflow.js';
import { getSecuritySettingsQuery } from '#/queries/firefly/getSecuritySettingsQuery.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { store } from '#/store/index.js';
import { pinCodeAtom } from '#/store/pinCode.js';

// Last status fetched in this session; the fallback when the status endpoint is unreachable.
let lastKnownPinCodeStatus: PinCodeStatus | undefined;

async function ensurePinCode(forceRequired = false) {
    // Frontend kill switch: when disabled, never require a PIN code.
    if (envs.external.NEXT_PUBLIC_PIN_CODE !== STATUS.Enabled) return;

    const fetched = await runInSafeAsync(
        () =>
            queryClient.fetchQuery({
                ...getSecuritySettingsQuery(),
                queryFn: async () => {
                    store.set(pinCodeAtom, null); // Clear cached pin code on each check

                    return getFireflyEndpoint().getPinCodeStatus();
                },
                staleTime: 1000 * 60 * 5, // 5 minutes
            }),
        {
            onError: (error) =>
                captureException(ExceptionId.RUNTIME_ERROR, error, {
                    handler: 'withPinCodeCheck',
                    op: 'getPinCodeStatus',
                }),
        },
    );
    if (fetched) lastKnownPinCodeStatus = fetched;

    // Fail closed: with no usable status the request is refused instead of signed without a PIN.
    const pinConfig = resolvePinCodeStatus(fetched, lastKnownPinCodeStatus);
    if (!pinConfig) throw new Error(t`Could not verify your PIN settings. Please try again.`);

    if (!pinConfig.enable && forceRequired) {
        throw new Error(t`A pin code is required to perform this action. Please enable it in your security settings.`);
    }
    if (!pinConfig.enable) return;

    if (isRunningInIframe()) {
        await iframeBridgeProvider.request(IframeBridgeMethod.FIREFLY_WALLET_OPEN, {});
    }

    // The prompt waits on a person; the host must not reload the iframe under it meanwhile.
    const release = holdHostStandby('pin-code');
    try {
        const pinCode = pinConfig.is_set_pin_code
            ? await runPinCodeWorkflow(PinCodeWorkflow.Authenticate)
            : await runPinCodeWorkflow(PinCodeWorkflow.Create);
        if (!pinCode) throw new UserRejectionError('Pin code entry was cancelled');

        return pinCode;
    } finally {
        release();
    }
}

/**
 * The PIN hash for a Safe submission the host page sends itself (a Cards pull or buyback over
 * the iframe bridge): the same check as `withPinCodeCheck`, answered as a value. `null` while
 * the PIN feature is off or the user has none; `cancelled` when the user dismissed the prompt.
 */
export async function requestPinCodeHash(forceRequired = false): Promise<PinCodeHashResult> {
    try {
        const pinCode = await ensurePinCode(forceRequired);
        return pinCode ? { hash: Md5.hashStr(pinCode) } : { hash: null, reason: 'none' };
    } catch (error) {
        if (error instanceof UserRejectionError) return { hash: null, reason: 'cancelled' };
        throw error;
    }
}

export async function withPinCodeCheck<T>(callback: (pinCode?: string) => Promise<T>): Promise<T> {
    // Skip scopes are opened by in-wallet flows only and never apply while a request
    // relayed from the host page is in flight (see pinCodeSkipScope).
    const pinCode = isPinCodeSkipActive() ? undefined : await ensurePinCode();

    try {
        return await callback(pinCode ? Md5.hashStr(pinCode) : undefined);
    } catch (err) {
        if (
            err instanceof FireflyApiError &&
            (err.code === FIREFLY_API_ERROR_CODES.PinCodeRequired || err.message.includes('Privy code is required'))
        ) {
            await queryClient.invalidateQueries({
                queryKey: getSecuritySettingsQuery().queryKey,
            });
            const newPinCode = await ensurePinCode(true);
            if (!newPinCode) throw new UserRejectionError('Pin code entry was cancelled');

            return callback(Md5.hashStr(newPinCode));
        }

        throw err;
    }
}
