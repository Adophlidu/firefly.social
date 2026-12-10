'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useInterval } from '@dimensiondev/hooks/useInterval';
import { FireflyApiError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { OTPExceededMaximumLimit } from '#/constants/error.js';
import { enqueueErrorMessage, enqueueMessageFromError, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { generateEmailOTP } from '#/providers/firefly/auth/generateEmailOTP.js';

const RESEND_COOLDOWN_SECONDS = 60;

/**
 * Sends a one-time passcode to an email address, then holds a 60s cooldown before the next send.
 * Resolves to `true` once the code is on its way; a failure is reported as a toast.
 */
export function useSendPasscode() {
    const [secondsLeft, setSecondsLeft] = useState(0);

    useInterval(
        () => {
            setSecondsLeft((prev) => prev - 1);
        },
        secondsLeft > 0 ? 1000 : null,
    );

    const [{ loading }, send] = useAsyncFn(
        async (email: string) => {
            if (secondsLeft > 0) return false;
            try {
                await generateEmailOTP(email);
                setSecondsLeft(RESEND_COOLDOWN_SECONDS);
                return true;
            } catch (error) {
                if (error instanceof OTPExceededMaximumLimit) {
                    enqueueWarningMessage(
                        <Trans>You have exceeded the maximum number of attempts. Please try again later.</Trans>,
                    );
                } else if (error instanceof FireflyApiError) {
                    // The backend refused the request (it answers a blocked address with a
                    // deliberately vague "Request failed"). Its message is the whole story,
                    // so show that instead of a client stack trace.
                    enqueueErrorMessage(<Trans>Failed to send.</Trans>, { description: error.message });
                } else {
                    enqueueMessageFromError(error, <Trans>Failed to send.</Trans>);
                }
                return false;
            }
        },
        [secondsLeft],
    );

    return { sending: loading, secondsLeft, send };
}
