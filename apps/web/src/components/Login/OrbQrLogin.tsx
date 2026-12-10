'use client';

import OrbLogo from '@dimensiondev/assets/orb.svg';
import { ORB_REPLY_COUNTDOWN, SEVEN_DAYS } from '@dimensiondev/constants/static';
import { AsyncStatus, Source } from '@dimensiondev/enums';
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { useCountdown } from '@dimensiondev/hooks/useCountdown';
import { useMounted } from '@dimensiondev/hooks/useMounted';
import { ReloadIcon } from '@dimensiondev/icons/ReloadIcon';
import { ClickableArea } from '@dimensiondev/ui/ClickableArea';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';
import { cn } from '@dimensiondev/utils/cn';
import { AbortError, ForbiddenError, InvalidResultError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { memo, useEffect, useState } from 'react';

import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import { FireflyAlreadyBoundError, InvalidOrbPermissionError } from '#/constants/error.js';
import { FAKE_REFRESH_TOKEN } from '#/constants/lens.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
import {
    enqueueForbiddenMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { getProfileDisplayHandle } from '#/helpers/getProfileDisplayHandle.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { getLensProfileById } from '#/providers/lens/getLensProfileById.js';
import { LensSession } from '#/providers/lens/Session.js';
import { lensSessionHolder } from '#/providers/lens/SessionHolder.js';
import { type OrbSignInQr, signInWithOrb } from '#/providers/orb/signInWithOrb.js';
import { getAccountPairs } from '#/providers/telemetry/captureAccountEvent.js';
import { TelemetryProvider } from '#/providers/telemetry/index.js';
import type { Profile } from '#/providers/types/SocialMedia.js';
import { EventId } from '#/providers/types/Telemetry.js';
import { addAccount } from '#/services/account.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

interface OrbQrLoginProps {
    /** QR code size in px */
    size?: number;
    onSuccess?: () => void;
    onConflict?: () => void;
}

/**
 * QR code that signs a Lens profile in through the Orb mobile app.
 * Headless: no modal chrome, no description.
 */
export const OrbQrLogin = memo(function OrbQrLogin({ size = 238, onSuccess, onConflict }: OrbQrLoginProps) {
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
    // each attempt owns its own PKCE state; bump to start a new one
    const [attempt, setAttempt] = useState(0);
    const [qr, setQr] = useState<OrbSignInQr | null>(null);

    const retrySignIn = () => {
        controller.current.abort();
        setAttempt((x) => x + 1);
    };

    useAsync(async () => {
        controller.current.renew();
        const signal = controller.current.signal;
        let conflictContext: { profile: Profile; session: LensSession } | undefined;
        try {
            setQr(null);
            setPollError(null);
            resetCountdown();
            const result = await signInWithOrb({
                signal,
                onQr(nextQr) {
                    setQr(nextQr);
                    startCountdown();
                },
            });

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
                // the browser-site flow never returns a refresh token
                FAKE_REFRESH_TOKEN,
                profile.address,
                result.idToken,
            );
            conflictContext = { profile, session };

            const account = {
                origin: 'orb' as const,
                profile,
                session,
                fireflySession: await bindOrRestoreFireflySession(session, signal),
            };
            const done = await addAccount(account, {
                signal,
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
            if (error instanceof AbortError || signal?.aborted) return;
            if (error instanceof ForbiddenError) {
                enqueueForbiddenMessage();
                setPollError(error);
                return;
            }
            if (error instanceof FireflyAlreadyBoundError) {
                const context = conflictContext;
                const lensProfileId = context?.profile.profileId ?? error.profileId;
                onConflict?.();
                openBindConflictModal({
                    source: Source.Lens,
                    accountLabel: context ? `@${getProfileDisplayHandle(context.profile)}` : undefined,
                    lookup: lensProfileId ? { lensProfileId } : undefined,
                    onSwitchAccount: context
                        ? async () => {
                              const fireflySession = await restoreFireflySession(context.session);
                              const done = await addAccount(
                                  {
                                      origin: 'orb' as const,
                                      profile: context.profile,
                                      session: context.session,
                                      fireflySession,
                                  },
                                  { forceOverwrite: true },
                              );
                              if (!done) return;
                              await lensSessionHolder.resumeSession(context.session);
                              onSuccess?.();
                              enqueueSuccessMessage(
                                  <Trans>Your {resolveSourceName(Source.Lens)} account is now connected</Trans>,
                              );
                              TelemetryProvider.captureEvent(EventId.ORB_LOGIN_IN_SUCCESS, {
                                  lens_accounts: getAccountPairs(Source.Lens),
                              });
                              TelemetryProvider.captureEvent(EventId.SIGN_IN_ORB_APP_SUCCESS, {});
                          }
                        : undefined,
                });
                setPollError(error);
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
    }, [attempt, setAsyncStatus]);

    useEffect(() => {
        return () => {
            stopCountdown();
            controller.current.abort();
        };
    }, []);

    const loading = !qr && !pollError;

    if (isMobile && qr) {
        return (
            <div className="flex w-full flex-col items-center gap-3">
                <a
                    className="flex h-12 w-full items-center justify-center rounded-xl bg-[#171717] text-base font-medium text-white"
                    href={qr.deepLink}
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
            disabled={scanned || !qr}
            className={cn('relative flex items-center justify-center', {
                'cursor-pointer': !scanned,
            })}
            onClick={retrySignIn}
        >
            {!qr ? (
                <div className="flex items-center justify-center" style={{ width: size + 32, height: size + 32 }}>
                    {loading ? (
                        <LoadingIcon size="lg" />
                    ) : (
                        <IconButton icon={ReloadIcon} label={t`Retry sign in`} size="lg" onClick={retrySignIn} />
                    )}
                </div>
            ) : (
                <ScannableQRCode
                    size={size}
                    url={qr.deepLink}
                    scanned={scanned}
                    countdown={count}
                    showReload={!!pollError}
                    logo={<OrbLogo width={size / 6} height={size / 6} />}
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
