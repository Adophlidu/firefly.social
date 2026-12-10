'use client';

import { FARCASTER_REPLY_COUNTDOWN } from '@dimensiondev/constants/static';
import { AsyncStatus, FarcasterSignType, FarcasterSignType as SignType, Source, STATUS } from '@dimensiondev/enums';
import { envs } from '@dimensiondev/envs/web';
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { useCountdown } from '@dimensiondev/hooks/useCountdown';
import { useMount } from '@dimensiondev/hooks/useMount';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { ScannableQRCode } from '@dimensiondev/ui/ScannableQRCode';
import { cn } from '@dimensiondev/utils/cn';
import { AbortError, ForbiddenError, NotAllowedError, TimeoutError } from '@dimensiondev/utils/error';
import { safeUnreachable } from '@dimensiondev/utils/unreachable';
import { Trans, useLingui } from '@lingui/react/macro';
import { useRouter } from '@tanstack/react-router';
import { ConnectorNotConnectedError } from '@wagmi/core';
import { useEffect, useState } from 'react';
import { UserRejectedRequestError } from 'viem';

import { LoginFarcasterRecoveryPhrase } from '#/components/Login/LoginFarcasterRecoveryPhrase.js';
import { SignupEntry } from '#/components/Profile/SignupEntry.js';
import { IS_MOBILE_DEVICE } from '#/constants/browser.js';
import {
    FarcasterPatchSignerError,
    FireflyAccountAbsentError,
    FireflyAlreadyBoundError,
    FireflyBindTimeoutError,
} from '#/constants/error.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
import { closeDraggablePopover, openDraggablePopover } from '#/controllers/openDraggablePopover.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import {
    enqueueForbiddenMessage,
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { resolveSourceName } from '#/helpers/resolveSourceName.js';
import { useCanBindMoreAccount } from '#/hooks/useCanBindMoreAccount.js';
import { FarcasterSession } from '#/providers/farcaster/Session.js';
import { getFarcasterProfileById } from '#/providers/firefly/farcaster-hub-v3/getFarcasterProfileById.js';
import {
    captureFarcasterLoginViewOpen,
    captureFirstTimeClickInLogin,
    captureReconnectClickInLogin,
    markFarcasterLoginCompleted,
    resetFarcasterLoginCompletion,
} from '#/providers/telemetry/captureFarcasterEvent.js';
import type { Account } from '#/providers/types/Account.js';
import { createAccountByFireflySponsorship } from '#/providers/warpcast/createAccountByFireflySponsorship.js';
import { createAccountByGrantPermission } from '#/providers/warpcast/createAccountByGrantPermission.js';
import { createAccountByRecoveryPhrase } from '#/providers/warpcast/createAccountByRecoveryPhrase.js';
import { createAccountByRelayService } from '#/providers/warpcast/createAccountByRelayService.js';
import { type AccountOptions, addAccount } from '#/services/account.js';
import { restoreFireflySession } from '#/services/restoreFireflySession.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

async function loginFarcaster(
    createAccount: () => Promise<Account>,
    {
        setAsyncStatus,
        ...options
    }: Omit<AccountOptions, 'source'> & {
        setAsyncStatus: (source: Source.Farcaster, status: AsyncStatus) => void;
    },
) {
    try {
        const account = await createAccount();

        setAsyncStatus(Source.Farcaster, AsyncStatus.Pending);
        const done = await addAccount(account, options);
        if (done) {
            enqueueSuccessMessage(<Trans>Your {resolveSourceName(Source.Farcaster)} account is now connected.</Trans>);
            markFarcasterLoginCompleted();
        }

        closeLoginModal();
        closeDraggablePopover();
    } catch (error) {
        // skip if the error is abort error
        if (AbortError.is(error)) return;

        // ignore cancel connect wallet error
        if (error instanceof ConnectorNotConnectedError) return;

        // user rejected request
        if (error instanceof UserRejectedRequestError) return;

        // if login timed out, let the user refresh the QR code
        if (error instanceof TimeoutError || error instanceof FireflyBindTimeoutError) {
            enqueueWarningMessage(<Trans>This QR code is no longer valid. Please scan a new one to continue.</Trans>);
            return;
        }

        // if the user is forbidden to login, show a forbidden message
        if (error instanceof ForbiddenError) {
            enqueueForbiddenMessage();
            return;
        }

        // if the account is already bound to another account, show conflict resolution modal without dropping current session
        if (error instanceof FireflyAlreadyBoundError) {
            const conflictSession = error.session;
            closeLoginModal();
            closeDraggablePopover();
            openBindConflictModal({
                source: Source.Farcaster,
                lookup: error.profileId ? { fid: error.profileId } : undefined,
                onSwitchAccount:
                    conflictSession instanceof FarcasterSession
                        ? async () => {
                              const fireflySession = await restoreFireflySession(conflictSession);
                              const profile = await getFarcasterProfileById(conflictSession.profileId);
                              const done = await addAccount(
                                  {
                                      origin: FarcasterSession.isRelayService(conflictSession) ? 'sync' : undefined,
                                      session: conflictSession,
                                      profile,
                                      fireflySession,
                                  },
                                  {
                                      ...options,
                                      signal: undefined,
                                      forceOverwrite: true,
                                  },
                              );
                              if (done) {
                                  enqueueSuccessMessage(
                                      <Trans>
                                          Your {resolveSourceName(Source.Farcaster)} account is now connected.
                                      </Trans>,
                                  );
                                  markFarcasterLoginCompleted();
                              }
                          }
                        : undefined,
            });
            return;
        }

        if (error instanceof FireflyAccountAbsentError) {
            enqueueWarningMessage(
                <Trans>Registered account not found. Please switch to another wallet and try again.</Trans>,
            );
            return;
        }

        // if any unhandled error occurs, close the modal
        // by this we don't need to do error handling in UI part.
        closeLoginModal();
        closeDraggablePopover();

        throw error;
    } finally {
        setAsyncStatus(Source.Farcaster, AsyncStatus.Idle);
    }
}

interface LoginFarcasterProps {
    signType: SignType | null;
}

export function LoginFarcaster({ signType }: LoginFarcasterProps) {
    const { t } = useLingui();
    const controller = useAbortController();
    const { setAsyncStatus } = useGlobalState();

    const [url, setUrl] = useState('');
    const [scanned, setScanned] = useState(false);
    const [showQr, setShowQr] = useState(false);
    // On mobile the picked flow lives only in the popover handler, so keep it here for retries.
    const [activeSignType, setActiveSignType] = useState<FarcasterSignType | null>(signType);

    const router = useRouter();
    const { history } = router;

    const [count, { startCountdown, stopCountdown, resetCountdown }] = useCountdown({
        countStart: FARCASTER_REPLY_COUNTDOWN,
        intervalMs: 1000,
        countStop: 0,
        isIncrement: false,
    });

    const { data: canBindMoreAccount } = useCanBindMoreAccount(Source.Farcaster);

    const [{ loading: loadingByGrantPermission }, onLoginByGrantPermission] = useAsyncFn(async () => {
        controller.current.renew();

        try {
            await loginFarcaster(
                () => {
                    const account = createAccountByGrantPermission((url) => {
                        resetCountdown();
                        startCountdown();
                        setScanned(false);
                        setUrl(url);
                    }, controller.current.signal);

                    setScanned(true);
                    stopCountdown();

                    return account;
                },
                {
                    setAsyncStatus,
                    skipReportFarcasterSigner: false,
                    signal: controller.current.signal,
                },
            );
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to login.</Trans>);
            throw error;
        }
    }, [controller, resetCountdown, startCountdown, stopCountdown, setAsyncStatus]);

    const [{ loading: loadingByRelayService }, onLoginByRelayService] = useAsyncFn(async () => {
        controller.current.renew();

        try {
            await loginFarcaster(
                async () => {
                    const account = await createAccountByRelayService((url) => {
                        resetCountdown();
                        startCountdown();
                        setScanned(false);
                        setUrl(url);
                    }, controller.current.signal);

                    setScanned(true);
                    stopCountdown();

                    return account;
                },
                { setAsyncStatus, signal: controller.current.signal },
            );
        } catch (error) {
            if (error instanceof FarcasterPatchSignerError) {
                enqueueInfoMessage(
                    <Trans>Failed to reconnect. Please scan another QR code to establish a new connection.</Trans>,
                );
                history.replace(`/farcaster?signType=${FarcasterSignType.FireflySponsorship}`);
                return;
            }
            if (IS_MOBILE_DEVICE) {
                enqueueMessageFromError(error, <Trans>Failed to login.</Trans>);
                history.replace(`/farcaster?signType=${FarcasterSignType.FireflySponsorship}`);
                return;
            }
            enqueueMessageFromError(error, <Trans>Failed to login.</Trans>);
            throw error;
        }
    }, [controller, history, resetCountdown, startCountdown, stopCountdown, setAsyncStatus]);

    const [{ loading: loadingBySponsorship }, onLoginByFireflySponsorship] = useAsyncFn(async () => {
        controller.current.renew();

        try {
            await loginFarcaster(
                async () => {
                    const account = createAccountByFireflySponsorship((url) => {
                        resetCountdown();
                        startCountdown();
                        setScanned(false);
                        setUrl(url);
                    }, controller.current.signal);

                    setScanned(true);
                    stopCountdown();

                    return account;
                },
                {
                    setAsyncStatus,
                    skipReportFarcasterSigner: false,
                    signal: controller.current.signal,
                },
            );
        } catch (error) {
            enqueueMessageFromError(error, <Trans>Failed to login.</Trans>);
            throw error;
        }
    }, [controller, resetCountdown, startCountdown, stopCountdown, setAsyncStatus]);

    const [{ loading: loadingByRecoveryPhrase }, onLoginByRecoveryPhrase] = useAsyncFn(
        async (mnemonic: string) => {
            controller.current.renew();

            try {
                await loginFarcaster(() => createAccountByRecoveryPhrase(mnemonic, controller.current.signal), {
                    setAsyncStatus,
                    signal: controller.current.signal,
                });
            } catch (error) {
                enqueueMessageFromError(error, <Trans>Failed to login.</Trans>);
                throw error;
            }
        },
        [controller, setAsyncStatus],
    );

    const onClick = (signType: FarcasterSignType | null) => {
        if (!signType) return;
        setActiveSignType(signType);

        switch (signType) {
            case SignType.GrantPermission:
                onLoginByGrantPermission();
                break;
            case SignType.RelayService:
                onLoginByRelayService();
                break;
            case SignType.FireflySponsorship:
                onLoginByFireflySponsorship();
                break;
            case SignType.RecoveryPhrase:
                // the form submits by itself
                if (!FEATURE_FLAGS.farcasterRecoveryPhrase) throw new NotAllowedError();
                break;
            default:
                safeUnreachable(signType);
                break;
        }
    };

    // Phones choose New Connect or Reconnect in a sheet first.
    const openChooser = () => {
        openDraggablePopover({
            content: (
                <div className="p-6">
                    <div className="text-center text-[18px] font-bold leading-[22px] text-main">
                        <Trans>Sign in with Farcaster</Trans>
                    </div>
                    <div className="mt-8 text-center text-[14px] leading-[16px] text-second">
                        <Trans>
                            Reconnect if you’ve used Farcaster to sign in before.
                            <br />
                            First time? New connect to get started.
                        </Trans>
                    </div>
                    {/* stacked and full width: side by side, "New Connect" wrapped onto two lines (#11829 SU7) */}
                    <div className="mt-8 flex flex-col gap-3">
                        <ActionButton
                            variant="secondary"
                            className="w-full flex-none"
                            onClick={() => {
                                captureFirstTimeClickInLogin();
                                onClick(FarcasterSignType.FireflySponsorship);
                                closeDraggablePopover();
                            }}
                        >
                            <Trans>New Connect</Trans>
                        </ActionButton>
                        <ActionButton
                            onClick={() => {
                                captureReconnectClickInLogin();
                                onClick(FarcasterSignType.RelayService);
                                closeDraggablePopover();
                            }}
                            className="w-full flex-none"
                        >
                            <Trans>Reconnect</Trans>
                        </ActionButton>
                    </div>
                    {FEATURE_FLAGS.farcasterRecoveryPhrase ? (
                        <div className="mt-4 text-center">
                            <button
                                onClick={() => {
                                    closeDraggablePopover();
                                    history.replace(`/farcaster?signType=${SignType.RecoveryPhrase}`);
                                }}
                                // a 44px tap target, not a 16px line of text
                                className="min-h-11 px-3 text-sm text-highlight hover:underline"
                            >
                                <Trans>Sign in with recovery phrase</Trans>
                            </button>
                        </div>
                    ) : null}
                </div>
            ),
        });
    };

    useMount(() => {
        resetFarcasterLoginCompletion();
        captureFarcasterLoginViewOpen(signType, IS_MOBILE_DEVICE);

        if (loadingByGrantPermission || loadingByRelayService || loadingBySponsorship) return;

        if (IS_MOBILE_DEVICE && !signType) {
            openChooser();
        } else {
            onClick(signType);
        }
    });

    useEffect(() => {
        return () => {
            if (IS_MOBILE_DEVICE) resetCountdown();
        };
    }, []);

    if (signType === SignType.RecoveryPhrase && FEATURE_FLAGS.farcasterRecoveryPhrase) {
        return <LoginFarcasterRecoveryPhrase loading={loadingByRecoveryPhrase} onSubmit={onLoginByRecoveryPhrase} />;
    }

    return (
        <div className="box-border flex flex-col rounded-xl p-6 pt-0 md:w-[500px]">
            {IS_MOBILE_DEVICE ? (
                <div className="flex min-h-[200px] w-full flex-col items-center justify-center gap-4">
                    {count === 0 ? (
                        <>
                            <div className="text-center text-sm leading-[16px] text-second">
                                <Trans>The connection has timed out. Please try again later.</Trans>
                            </div>
                            <ActionButton className="w-full" onClick={() => onClick(activeSignType)}>
                                <Trans>Try again</Trans>
                            </ActionButton>
                        </>
                    ) : url ? (
                        <>
                            <div className="text-center text-sm leading-[16px] text-second">
                                <Trans>Please confirm the login with Farcaster.</Trans>
                            </div>
                            <ActionButton
                                className="w-full"
                                onClick={() => {
                                    location.href = url;
                                }}
                            >
                                <Trans>Open Warpcast</Trans>
                            </ActionButton>
                            {showQr ? (
                                <button
                                    type="button"
                                    aria-label={t`Refresh QR code`}
                                    disabled={scanned}
                                    className={cn(
                                        'relative flex items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-highlight',
                                        {
                                            'cursor-pointer': !scanned,
                                        },
                                    )}
                                    onClick={() => {
                                        if (scanned) return;
                                        controller.current.abort();
                                        resetCountdown();
                                        setUrl('');
                                        onClick(activeSignType);
                                    }}
                                >
                                    <ScannableQRCode url={url} scanned={scanned} countdown={count} />
                                    {scanned ? (
                                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                                            <LoadingIcon />
                                        </div>
                                    ) : null}
                                </button>
                            ) : (
                                <button
                                    className="text-xs text-highlight hover:underline"
                                    onClick={() => setShowQr(true)}
                                >
                                    <Trans>Scan from another device</Trans>
                                </button>
                            )}
                        </>
                    ) : activeSignType ? (
                        <>
                            <LoadingIcon />
                            <div className="mt-2 text-center text-sm leading-[16px] text-second">
                                <Trans>Please confirm the login with Farcaster.</Trans>
                            </div>
                        </>
                    ) : (
                        // Nothing chosen yet: no spinner or "confirm" behind the chooser sheet, and a way
                        // back to it if the sheet was dismissed (#11829 SU7).
                        <ActionButton className="w-full flex-none" onClick={openChooser}>
                            <Trans>Sign in with Farcaster</Trans>
                        </ActionButton>
                    )}
                </div>
            ) : (
                <div className="flex w-full flex-col items-center gap-4">
                    {url ? (
                        <>
                            <div className="text-center text-xs leading-4 text-second">
                                {signType === SignType.GrantPermission ? (
                                    <Trans>
                                        Scan this QR code to establish a new connection via Farcaster for free.
                                    </Trans>
                                ) : signType === SignType.RelayService ? (
                                    <Trans>
                                        Scan this QR code if you’ve used Farcaster to sign in before.
                                        <br />
                                        <button
                                            onClick={() => {
                                                captureFirstTimeClickInLogin();
                                                history.replace(
                                                    `/farcaster?signType=${FarcasterSignType.FireflySponsorship}`,
                                                );
                                            }}
                                            className="inline text-highlight hover:underline"
                                        >
                                            First time
                                        </button>
                                        ? Go here to get started.
                                    </Trans>
                                ) : signType === SignType.FireflySponsorship ? (
                                    <Trans>
                                        Scan this QR code to establish a new connection via Farcaster for free.
                                    </Trans>
                                ) : null}
                            </div>
                            <div
                                className={cn('relative flex items-center justify-center', {
                                    'cursor-pointer': !scanned,
                                })}
                                onClick={() => {
                                    if (scanned) return;
                                    controller.current.abort();
                                    resetCountdown();
                                    setUrl('');
                                    onClick(signType);
                                }}
                            >
                                <ScannableQRCode url={url} scanned={scanned} countdown={count} />
                                {scanned ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                                        <LoadingIcon />
                                    </div>
                                ) : null}
                            </div>
                            <div className="text-center text-xs leading-4 text-second">
                                {signType === SignType.GrantPermission || signType === SignType.FireflySponsorship ? (
                                    <button
                                        onClick={() => {
                                            captureReconnectClickInLogin();
                                            history.replace(`/farcaster?signType=${SignType.RelayService}`);
                                        }}
                                        className="inline text-highlight hover:underline"
                                    >
                                        <Trans>Already signed in before?</Trans>
                                    </button>
                                ) : signType === SignType.RelayService &&
                                  canBindMoreAccount &&
                                  envs.external.NEXT_PUBLIC_FARCASTER_SIGNUP === STATUS.Enabled ? (
                                    <Trans>
                                        No Farcaster account?{' '}
                                        <SignupEntry
                                            className="text-highlight"
                                            source={Source.Farcaster}
                                            onClick={() => closeLoginModal()}
                                        >
                                            Sign up
                                        </SignupEntry>{' '}
                                        on Firefly
                                    </Trans>
                                ) : null}
                            </div>
                            {signType === SignType.RelayService && FEATURE_FLAGS.farcasterRecoveryPhrase ? (
                                <button
                                    onClick={() => history.replace(`/farcaster?signType=${SignType.RecoveryPhrase}`)}
                                    className="text-center text-xs leading-4 text-highlight hover:underline"
                                >
                                    <Trans>Sign in with recovery phrase</Trans>
                                </button>
                            ) : null}
                        </>
                    ) : (
                        <div className="flex min-h-[200px] flex-col items-center justify-center">
                            <LoadingIcon />
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
