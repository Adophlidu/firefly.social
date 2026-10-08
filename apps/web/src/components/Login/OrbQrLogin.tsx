'use client';

import ReloadIcon from '@dimensiondev/assets/reload.svg';
import { ORB_REPLY_COUNTDOWN, SEVEN_DAYS } from '@dimensiondev/constants/static';
import { AsyncStatus, Source } from '@dimensiondev/enums';
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { useAsyncRetry } from '@dimensiondev/hooks/useAsyncRetry';
import { useCountdown } from '@dimensiondev/hooks/useCountdown';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';
import { classNames } from '@dimensiondev/utils/classNames';
import { AbortError, ForbiddenError, InvalidResultError } from '@dimensiondev/utils/error';
import { retry } from '@dimensiondev/utils/retry';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { InvalidOrbPermissionError } from '#/constants/error.js';
import { FAKE_REFRESH_TOKEN } from '#/constants/lens.js';
import {
    enqueueForbiddenMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import { initSignIn } from '#/providers/orb/initSignIn.js';
import { pollSignIn } from '#/providers/orb/pollSignIn.js';
import { getAccountPairs } from '#/providers/telemetry/captureAccountEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { addAccount } from '#/services/account.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface OrbQrLoginProps {
    /** QR code size in px */
    size?: number;
    onSuccess?: () => void;
}

/**
 * QR code that signs a Lens profile in through the Orb mobile app.
 * Headless: no modal chrome, no description.
 */
export const OrbQrLogin = memo(function OrbQrLogin({ size = 238, onSuccess }: OrbQrLoginProps) {
    const controller = useAbortController();
    const { setAsyncStatus } = useGlobalState();
    // the device is only known on the client; keep the server markup for the first render
    const isMobile = useMounted() && IS_MOBILE_DEVICE;
    const [scanned, setScanned] = useState(false);
    const [pollError, setPollError] = useState<Error | null>(null);
    const [count, { startCountdown, stopCountdown, resetCountdown }] = useCountdown({
        countStart: ORB_REPLY_COUNTDOWN,
        intervalMs: 1000,
        countStop: 0,
        isIncrement: false,
    });
    const { loading: initSignInLoading, value: initSignInData, retry: retryInitSignIn } = useAsyncRetry(initSignIn, []);

    useAsync(async () => {
        try {
            controller.current.renew();
            if (!initSignInData) return;
            setPollError(null);
            resetCountdown();
            startCountdown();
            const result = await retry(
                async (signal) => {
                    const pollResult = await pollSignIn(initSignInData.secret, signal);

                    if (!pollResult.processed) throw new InvalidResultError();

                    return pollResult;
                },
                {
                    times: 20,
                    signal: controller.current.signal,
                },
            );

            stopCountdown();

            setScanned(true);
            setAsyncStatus(Source.Lens, AsyncStatus.Pending);

            const profile = await getLensProfileById(result.user_id);
            if (!profile.address) throw new Error(t`Failed to login profile by orb`);

            if (!result.accessToken) {
                throw new InvalidOrbPermissionError();
            }

            const session = new LensSession(
                profile.profileId,
                result.accessToken,
                Date.now(),
                Date.now() + SEVEN_DAYS,
                result.refreshToken || FAKE_REFRESH_TOKEN,
                profile.address,
                result.idToken || '',
            );

            const account = {
                origin: 'orb' as const,
                profile,
                session,
                fireflySession: await bindOrRestoreFireflySession(session, controller.current.signal),
            };
            const done = await addAccount(account, {
                signal: controller.current.signal,
            });
            if (!done) return;

            await lensSessionHolder.resumeSession(session);

            onSuccess?.();
            enqueueSuccessMessage(<Trans>Your {resolveSourceName(Source.Lens)} account is now connected</Trans>);
            TelemetryProvider.captureEvent(EventId.ORB_LOGIN_IN_SUCCESS, {
                lens_accounts: getAccountPairs(Source.Lens),
            });
            TelemetryProvider.captureEvent(EventId.SIGN_IN_ORB_APP_SUCCESS, {});
        } catch (error) {
            if (error instanceof AbortError) return;
            if (error instanceof ForbiddenError) {
                enqueueForbiddenMessage();
                return;
            }
            if (error instanceof InvalidResultError) {
                enqueueWarningMessage(
                    <Trans>This QR code is no longer valid. Please scan a new one to continue.</Trans>,
                );
                setPollError(error);
                return;
            }
            if (error instanceof InvalidOrbPermissionError) {
                enqueueWarningMessage(<Trans>Sorry, give edit permission from Orb is necessary to continue.</Trans>);
                setPollError(error);
                throw error;
            }
            enqueueMessageFromError(error, <Trans>Failed to login lens with orb</Trans>);
            setPollError(error as Error);
            throw error;
        } finally {
            setScanned(false);
            setAsyncStatus(Source.Lens, AsyncStatus.Idle);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initSignInData, setAsyncStatus]);

    useEffect(() => {
        return () => {
            stopCountdown();
            controller.current.abort();
        };
    }, []);

    if (isMobile && initSignInData && !initSignInLoading) {
        return (
            <div className="flex w-full flex-col items-center gap-3">
                <a
                    className="flex h-12 w-full items-center justify-center rounded-xl bg-[#171717] text-base font-medium text-white"
                    href={initSignInData.deepLink}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Trans>Open Orb App</Trans>
                </a>
                {scanned ? <LoadingIcon /> : null}
            </div>
        );
    }

    return (
        <ClickableArea
            disabled={scanned || initSignInLoading || !initSignInData}
            className={classNames('relative flex items-center justify-center', {
                'cursor-pointer': !scanned,
            })}
            onClick={() => {
                controller.current.abort();

                retryInitSignIn();
            }}
        >
            {initSignInLoading || !initSignInData ? (
                <div className="flex items-center justify-center" style={{ width: size + 32, height: size + 32 }}>
                    {initSignInLoading ? (
                        <LoadingIcon size={26} />
                    ) : (
                        <ClickableButton onClick={retryInitSignIn} aria-label="Retry sign in">
                            <ReloadIcon width={36} height={36} />
                        </ClickableButton>
                    )}
                </div>
            ) : (
                <ScannableQRCode
                    size={size}
                    url={initSignInData.deepLink}
                    scanned={scanned}
                    countdown={count}
                    showReload={!!pollError}
                />
            )}
            {scanned ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <LoadingIcon />
                </div>
            ) : null}
        </ClickableArea>
    );
});
