'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useInterval } from '@dimensiondev/hooks/useInterval';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans } from '@lingui/react/macro';
import { useState } from 'react';

import { DisposableEmailError, OTPExceededMaximumLimit } from '#/constants/error.js';
import { EMAIL_REGEX } from '#/constants/regexp.js';
import { enqueueMessageFromError, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { generateEmailOTP } from '#/providers/firefly/auth/generateEmailOTP.js';

interface Props {
    email: string;
    disabled: boolean;
    /** Called with the address once a passcode has been sent to it. */
    onSent?: (email: string) => void;
}

export function SendPasscodeButton({ email, disabled, onSent }: Props) {
    const [isFirstSendCode, setIsFirstSendCode] = useState(true);
    const [secondsLeft, setSecondsLeft] = useState(0);

    useInterval(
        () => {
            setSecondsLeft((prev) => prev - 1);
        },
        secondsLeft > 0 ? 1000 : null,
    );

    const [{ loading }, handleSendPasscode] = useAsyncFn(async () => {
        if (!EMAIL_REGEX.test(email)) {
            enqueueWarningMessage(<Trans>Sorry, the email you entered is invalid</Trans>);
            return;
        }
        if (secondsLeft > 0) return;

        try {
            await generateEmailOTP(email);
            if (isFirstSendCode) setIsFirstSendCode(false);
            setSecondsLeft(60);
            onSent?.(email);
            enqueueSuccessMessage(<Trans>One-time passcode sent to you</Trans>);
        } catch (error) {
            if (error instanceof OTPExceededMaximumLimit) {
                enqueueWarningMessage(
                    <Trans>You have exceeded the maximum number of attempts. Please try again later.</Trans>,
                );
            } else if (error instanceof DisposableEmailError) {
                enqueueWarningMessage(
                    <Trans>Disposable email addresses are not supported. Please use a different email address.</Trans>,
                );
            } else {
                enqueueMessageFromError(error, <Trans>Failed to send.</Trans>);
            }
            throw error;
        }
    }, [secondsLeft, email, isFirstSendCode, onSent]);

    return (
        <ClickableButton
            loading={loading}
            onClick={handleSendPasscode}
            disabled={secondsLeft > 0 || loading || disabled}
            className="whitespace-nowrap rounded-lg border border-main bg-transparent px-[22px] py-[5px] text-small font-bold leading-6 text-main"
            onlyLoading
        >
            {loading ? (
                <LoadingIcon className="size-[18px] text-primaryBottom" />
            ) : secondsLeft > 0 ? (
                `${secondsLeft}s`
            ) : isFirstSendCode ? (
                <Trans>Send</Trans>
            ) : (
                <Trans>Resend</Trans>
            )}
        </ClickableButton>
    );
}
