import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useCountdown } from '@dimensiondev/hooks/useCountdown';
import { useMount } from '@dimensiondev/hooks/useMount';
import { Trans } from '@lingui/react/macro';
import { useAtomValue } from 'jotai';
import { memo } from 'react';

import { Button } from '#/components/Button.js';
import { PinCodeAction, PinCodeWorkflow } from '#/constants/pinCode.js';
import { enqueueErrorMessage } from '#/helpers/enqueueMessage.js';
import { logger } from '#/lib/Logger.js';
import { getFireflyEndpoint } from '#/store/fireflyEndpoint.js';
import { emailAtom, isBusyAtom, stepValueRecordAtom, workflowAtom } from '#/store/pinCode.js';

const COUNTDOWN_SECONDS = 60;

export const EmailCodeCountdown = memo(function EmailCodeCountdown() {
    const workflow = useAtomValue(workflowAtom);
    const email = useAtomValue(emailAtom);
    const valueRecord = useAtomValue(stepValueRecordAtom);
    const isBusy = useAtomValue(isBusyAtom);
    const [value, { startCountdown, resetCountdown }] = useCountdown({
        countStart: 0,
        countStop: COUNTDOWN_SECONDS,
        intervalMs: 1000,
        isIncrement: true,
    });

    useMount(() => {
        startCountdown();
    });

    const emailAddress = !workflow
        ? null
        : workflow === PinCodeWorkflow.ResetPinCode
          ? email
          : valueRecord[PinCodeAction.SetEmail];
    const [{ loading }, resendCode] = useAsyncFn(async () => {
        if (!emailAddress) return;

        try {
            await getFireflyEndpoint().sendCodeToEmail(emailAddress);
            resetCountdown();
            startCountdown();
        } catch (error) {
            logger.error('Failed to resend code to email', { error });
            enqueueErrorMessage(
                error instanceof Error ? error.message : 'Failed to resend code. Please try again later.',
            );
        }
    }, [emailAddress, startCountdown, resetCountdown]);

    const time = Math.max(0, COUNTDOWN_SECONDS - value);
    const disabled = time > 0 || isBusy || loading;

    return (
        <div className="mt-4 flex justify-center">
            <Button
                variant="outline"
                disabled={disabled}
                loading={loading}
                onClick={disabled ? undefined : resendCode}
                className="h-8 rounded-full border border-main py-1.5 text-[13px] font-bold text-main"
            >
                {time > 0 ? <Trans id="second">{time}s</Trans> : <Trans>Resend</Trans>}
            </Button>
        </div>
    );
});
