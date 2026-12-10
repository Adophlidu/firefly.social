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
 * Sends a one-time passcode to an email address, then holds a 60s cooldown before resending
 * to the same address. Resolves to `true` once a code is on its way to `email`; a failure is
 * reported as a toast.
 */
export function useSendPasscode() {
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [sentTo, setSentTo] = useState<string | null>(null);

    useInterval(
        () => {
            setSecondsLeft((prev) => prev - 1);
        },
        secondsLeft > 0 ? 1000 : null,
    );

    const [{ loading }, send] = useAsyncFn(
        async (email: string) => {
            // the code sent moments ago is still valid; a different address gets its own code now.
            // Addresses compare case-insensitively: A@example.com and a@example.com are one inbox.
            const address = email.trim().toLowerCase();
            if (secondsLeft > 0 && address === sentTo) return true;
            try {
                await generateEmailOTP(email);
                setSentTo(address);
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
        [secondsLeft, sentTo],
    );

    return { sending: loading, secondsLeft, send };
}
