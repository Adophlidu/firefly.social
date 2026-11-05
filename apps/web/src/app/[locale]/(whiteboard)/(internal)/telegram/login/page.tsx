'use client';

import { useRouter } from '@bprogress/next';
import FullLogo from '@dimensiondev/assets/logo-full.svg';
import { AsyncStatus, SessionType, Source } from '@dimensiondev/enums';
import { useAsync } from '@dimensiondev/hooks/useAsync';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Loading } from '@dimensiondev/ui/Loading';
import { delay } from '@dimensiondev/utils/delay';
import { AbortError, ForbiddenError } from '@dimensiondev/utils/error';
import { Trans } from '@lingui/react/macro';
import dayjs from 'dayjs';
import { useSearchParams } from 'next/navigation.js';
import { Suspense, useMemo, useRef, useState } from 'react';

import { OpenFireflyAppButton } from '#/components/OpenFireflyAppButton.js';
import { FireflyAlreadyBoundError } from '#/constants/error.js';
import { createDummyProfileFromThirdPartySession } from '#/helpers/createDummyProfile.js';
import {
    enqueueForbiddenMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { isSameSession } from '#/helpers/isSameSession.js';
import { consumeTelegramAuthIntent, resolveTelegramCallbackAction } from '#/helpers/telegramAuthIntent.js';
import { usePersistHydrated } from '#/hooks/usePersistHydrated.js';
import { fireflySessionHolder } from '#/providers/firefly/SessionHolder.js';
import { ThirdPartySession } from '#/providers/third-party/Session.js';
import { addAccount } from '#/services/account.js';
import { bindOrRestoreFireflySession } from '#/services/bindOrRestoreFireflySession.js';
import { resolveSignupReturnPath } from '#/services/resolveSignupReturnPath.js';
import { useFireflyProfileStore } from '#/store/useProfileStore/useFireflyProfileStore.js';
import { useThirdPartyProfileStore } from '#/store/useProfileStore/useThirdPartyProfileStore.js';
import { DeviceType } from '#/types/device.js';

function TelegramLoginPage() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const os = searchParams.get('os') || undefined;
    const token = searchParams.get('token') || undefined;
    const schemes = useMemo(() => {
        if (!token) return;
        return {
            [DeviceType.IOS]: `firefly://authentication/telegram/callback?token=${token}`,
            [DeviceType.Android]: `firefly://authentication/telegram/callback?token=${token}`,
        };
    }, [token]);

    // Whether the token is bound to an account or signs the visitor in depends on the Firefly
    // session, so wait until the store has restored it (or found none) before deciding.
    const fireflyHydrated = usePersistHydrated(useFireflyProfileStore);
    const fireflyStatus = useFireflyProfileStore.use.status();
    const ready = fireflyHydrated && fireflyStatus === AsyncStatus.Idle;

    // While set, the page is waiting for the visitor to press the button before anything is bound
    // or signed in. `kind` only picks the wording. Requiring this gesture is a second layer on top
    // of the intent check: a bind can then never come from navigation alone (a prefetch, an
    // auto-opened tab, a redirect), only from a real click.
    const [confirm, setConfirm] = useState<{ kind: 'bind' | 'signin'; resolve: (confirmed: boolean) => void } | null>(
        null,
    );

    // the effect can run twice (StrictMode, a remount); log in once per token
    const startedFor = useRef<string | null>(null);

    useAsync(async () => {
        if (os !== 'web' || !token || !ready) return;
        if (startedFor.current === token) return;
        startedFor.current = token;

        try {
            // The token in the URL is the whole credential, so a link made from someone else's
            // Telegram login must not act on its own (see telegramAuthIntent).
            const intent = consumeTelegramAuthIntent();
            const refuse = () => {
                enqueueWarningMessage(
                    <Trans>
                        This Telegram link was not requested from this browser. To connect Telegram, start again from
                        Firefly.
                    </Trans>,
                );
                router.replace(resolveSignupReturnPath());
            };

            if (resolveTelegramCallbackAction(intent, fireflySessionHolder.session?.profileId ?? null) === 'reject') {
                refuse();
                return;
            }

            // Second layer: never bind or sign in straight from a page load. Ask for a deliberate
            // click first; the screen says what is about to happen so the visitor can back out.
            const confirmed = await new Promise<boolean>((resolve) =>
                setConfirm({ kind: fireflySessionHolder.session ? 'bind' : 'signin', resolve }),
            );
            setConfirm(null);
            if (!confirmed) {
                router.replace(resolveSignupReturnPath());
                return;
            }

            // The session can change while the screen is open (another tab signs in, out, or
            // switches account). Re-check against the live session; only a now-forbidden bind aborts.
            if (resolveTelegramCallbackAction(intent, fireflySessionHolder.session?.profileId ?? null) === 'reject') {
                refuse();
                return;
            }

            const session = new ThirdPartySession(
                SessionType.Telegram,
                '',
                token,
                Date.now(),
                dayjs(Date.now()).add(1, 'y').unix(),
            );

            const accounts = useThirdPartyProfileStore.getState().accounts;
            const foundNewSessionFromServer = !accounts.some((x) =>
                isSameSession(session, x.session as ThirdPartySession),
            );
            if (!foundNewSessionFromServer) return;

            const result = await addAccount(
                {
                    session,
                    profile: createDummyProfileFromThirdPartySession(Source.Telegram, session),
                    fireflySession: foundNewSessionFromServer ? await bindOrRestoreFireflySession(session) : undefined,
                },
                {
                    skipBelongsToCheck: !foundNewSessionFromServer,
                    skipResumeFireflyAccounts: !foundNewSessionFromServer,
                    skipResumeFireflySession: !foundNewSessionFromServer,
                    skipSyncAccounts: !foundNewSessionFromServer,
                },
            );

            if (!result) {
                router.replace(resolveSignupReturnPath());
                return;
            }

            enqueueSuccessMessage(<Trans>Your Telegram account is now connected</Trans>);

            await delay(1000);

            router.replace(resolveSignupReturnPath());
        } catch (error) {
            if (AbortError.is(error)) return;
            if (error instanceof ForbiddenError) {
                enqueueForbiddenMessage();
                router.replace(resolveSignupReturnPath());
                return;
            }
            if (error instanceof FireflyAlreadyBoundError) {
                enqueueWarningMessage(<Trans>This Telegram account is already linked</Trans>);
                router.replace(resolveSignupReturnPath());
                return;
            }
            enqueueMessageFromError(error, <Trans>Oops... Something went wrong. Please try again</Trans>);
            router.replace(resolveSignupReturnPath());
            throw error;
        }
    }, [os, ready, router, token]);

    if (os === 'web' && confirm) {
        return (
            <div className="absolute inset-0 flex flex-col items-center gap-10 bg-white px-9 pt-20 text-black dark:bg-black dark:text-white md:pt-[124px]">
                <FullLogo width={240} height={240} />
                <div className="flex w-full flex-col gap-6 md:max-w-[343px]">
                    <div className="flex flex-col gap-2 text-center">
                        <h1 className="text-xl font-bold">
                            {confirm.kind === 'bind' ? (
                                <Trans>Connect Telegram?</Trans>
                            ) : (
                                <Trans>Sign in with Telegram?</Trans>
                            )}
                        </h1>
                        <p className="text-medium text-second">
                            {confirm.kind === 'bind' ? (
                                <Trans>
                                    This connects a Telegram account to your Firefly account. Continue only if you just
                                    started this from Firefly. If someone sent you this link, cancel.
                                </Trans>
                            ) : (
                                <Trans>
                                    Continue only if you just chose Telegram on Firefly to sign in. If someone sent you
                                    this link, cancel.
                                </Trans>
                            )}
                        </p>
                    </div>
                    <div className="flex flex-col-reverse gap-3 md:flex-row">
                        <ActionButton variant="secondary" onClick={() => confirm.resolve(false)}>
                            <Trans>Cancel</Trans>
                        </ActionButton>
                        <ActionButton onClick={() => confirm.resolve(true)}>
                            <Trans>Continue</Trans>
                        </ActionButton>
                    </div>
                </div>
            </div>
        );
    }

    if (os === 'web') {
        return (
            <div className="absolute inset-0 flex flex-col items-center gap-[178px] bg-white pt-20 dark:bg-black md:pt-[124px]">
                <Loading />
            </div>
        );
    }

    return (
        <div className="absolute inset-0 flex flex-col items-center gap-[178px] bg-white pt-20 dark:bg-black md:pt-[124px]">
            <FullLogo width={240} height={240} className="text-black dark:text-white" />
            <div className="w-full px-9 md:max-w-[311px] md:px-0">
                <OpenFireflyAppButton
                    className="w-full rounded-xl bg-black px-5 py-2 text-center text-xl font-bold text-white dark:bg-white dark:text-[#181A20]"
                    schemes={schemes}
                >
                    <Trans>Open in Firefly App</Trans>
                </OpenFireflyAppButton>
            </div>
        </div>
    );
}

function TelegramLoginFallback() {
    return (
        <div className="absolute inset-0 flex flex-col items-center gap-[178px] bg-white pt-20 dark:bg-black md:pt-[124px]">
            <Loading />
        </div>
    );
}

export default function Page() {
    return (
        <Suspense fallback={<TelegramLoginFallback />}>
            <TelegramLoginPage />
        </Suspense>
    );
}
