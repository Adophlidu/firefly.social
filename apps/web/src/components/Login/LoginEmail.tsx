'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { formInputClassName } from '@dimensiondev/ui/FormInput';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { AbortError, ForbiddenError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { useRef, useState } from 'react';

import { SendPasscodeButton } from '#/components/Login/SendPasscodeButton.js';
import { FireflyAlreadyBoundError } from '#/constants/error.js';
import { EMAIL_REGEX } from '#/constants/regexp.js';
import { closeLoginModal } from '#/controllers/openLoginModal.js';
import {
    enqueueForbiddenMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
    enqueueWarningMessage,
} from '#/helpers/enqueueMessage.js';
import { createAccountByPasscode } from '#/providers/email/createAccountByPasscode.js';
import type { ThirdPartySession } from '#/providers/third-party/Session.js';
import { thirdPartySessionHolder } from '#/providers/third-party/SessionHolder.js';
import type { Account } from '#/providers/types/Account.js';
import { type AccountOptions, addAccount } from '#/services/account.js';
import { useGlobalState } from '#/store/useGlobalStore.js';

async function loginEmail(
    createAccount: () => Promise<Account>,
    {
        setAsyncStatus,
        ...options
    }: Omit<AccountOptions, 'source'> & {
        setAsyncStatus: (source: Source.Email, status: AsyncStatus) => void;
    },
) {
    try {
        const account = await createAccount();
        const done = await addAccount(account, {
            ...options,
            async setAsCurrent({ session }) {
                setAsyncStatus(Source.Email, AsyncStatus.Pending);
                await thirdPartySessionHolder.resumeSession(session as ThirdPartySession);
                setAsyncStatus(Source.Email, AsyncStatus.Idle);
            },
        });
        if (done) {
            enqueueSuccessMessage(<Trans>Your email is now connected.</Trans>);
        }
        closeLoginModal();
    } catch (error) {
        if (AbortError.is(error)) return;
        if (error instanceof ForbiddenError) {
            enqueueForbiddenMessage();
            return;
        }
        if (error instanceof FireflyAlreadyBoundError) {
            enqueueWarningMessage(<Trans>This Email is already linked</Trans>);
            return;
        }
        if (error instanceof Error) {
            enqueueMessageFromError(error, <Trans>Connection failed. {error.message}</Trans>);
            return;
        }
        throw error;
    }
}

export function LoginEmail() {
    const controller = useAbortController();
    const { setAsyncStatus } = useGlobalState();
    const [email, setEmail] = useState('');
    const [passcode, setPasscode] = useState('');
    const [sentTo, setSentTo] = useState<string | null>(null);

    const emailRef = useRef<HTMLInputElement>(null);
    const passcodeRef = useRef<HTMLInputElement>(null);

    const isValidEmail = EMAIL_REGEX.test(email);
    const isValidPasscode = passcode.length === 6 && passcode.match(/^\d+$/);

    const [{ loading }, login] = useAsyncFn(async () => {
        controller.current.renew();
        if (!isValidEmail) {
            enqueueWarningMessage(<Trans>Sorry, the email you entered is invalid</Trans>);
            return;
        }

        if (!isValidPasscode) {
            enqueueWarningMessage(<Trans>Sorry, the passcode you entered is invalid</Trans>);
            return;
        }

        await loginEmail(() => createAccountByPasscode(email, passcode), {
            setAsyncStatus,
            signal: controller.current.signal,
        });
    }, [controller, email, passcode, isValidEmail, isValidPasscode, setAsyncStatus]);

    return (
        <form className="box-border flex w-[452px] flex-col items-center gap-[20px] px-6 pb-6 max-md:w-full">
            <h2 className="text-center text-xs text-second">
                <Trans>
                    Enter your email address below, and we’ll send a one-time passcode to confirm your address
                </Trans>
            </h2>
            <div className="flex w-[300px] flex-col gap-5 max-md:w-full">
                <div
                    className={formInputClassName({
                        className:
                            'group flex grow items-center gap-2 px-3 focus-within:ring-2 focus-within:ring-highlight',
                    })}
                >
                    <MailIcon width={18} height={18} className="shrink-0 text-second" />
                    <input
                        ref={emailRef}
                        disabled={loading}
                        // Email keyboard, no auto-capital and autofill (#11829 SU9). 16px on phones:
                        // iOS Safari zooms into any focused field below that.
                        type="email"
                        inputMode="email"
                        name="account"
                        autoFocus
                        autoComplete="email"
                        autoCapitalize="off"
                        spellCheck="false"
                        placeholder={t`Your email address`}
                        aria-label={t`Your email address`}
                        className="min-w-0 flex-1 border-none bg-transparent p-0 text-base text-main outline-none placeholder:text-secondary focus:ring-0"
                        value={email}
                        onChange={(ev) => setEmail(ev.currentTarget.value)}
                    />
                    {email ? (
                        <ClearButton
                            type="button"
                            className="hidden shrink-0 group-focus-within:inline-flex group-hover:inline-flex"
                            IconProps={{ className: 'group-hover:text-highlight group-focus-within:text-highlight' }}
                            size="sm"
                            onClick={() => {
                                setEmail('');
                                emailRef.current?.focus();
                            }}
                        />
                    ) : null}
                </div>
                <div className="flex items-center justify-between gap-2">
                    <div
                        className={formInputClassName({
                            className:
                                'group flex grow items-center gap-2 px-3 focus-within:ring-2 focus-within:ring-highlight',
                        })}
                    >
                        <LockIcon width={18} height={18} className="shrink-0 text-second" />
                        <input
                            ref={passcodeRef}
                            disabled={loading}
                            // The six-digit code: visible, number pad, and one-time-code so iOS can
                            // offer it from Mail or Messages (#11829 SU9).
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            name="one-time-code"
                            autoComplete="one-time-code"
                            spellCheck="false"
                            placeholder={t`One-time passcode`}
                            aria-label={t`One-time passcode`}
                            className="min-w-0 flex-1 border-none bg-transparent p-0 text-base text-main outline-none placeholder:text-secondary focus:ring-0"
                            value={passcode}
                            onChange={(ev) => setPasscode(ev.currentTarget.value)}
                        />
                        {passcode ? (
                            <ClearButton
                                type="button"
                                className="hidden shrink-0 group-focus-within:inline-flex group-hover:inline-flex"
                                IconProps={{
                                    className: 'group-hover:text-highlight group-focus-within:text-highlight',
                                }}
                                size="sm"
                                onClick={() => {
                                    setPasscode('');
                                    passcodeRef.current?.focus();
                                }}
                            />
                        ) : null}
                    </div>
                    <SendPasscodeButton email={email} disabled={!email || !isValidEmail} onSent={setSentTo} />
                </div>
                {sentTo && sentTo === email ? (
                    <p className="-mt-3 text-xs text-second">
                        <Trans>
                            Sent to {sentTo}. It can take up to a minute to arrive; check your spam folder if you don’t
                            see it.
                        </Trans>
                    </p>
                ) : null}
                <ActionButton
                    className="flex-none"
                    disabled={loading || !email || !passcode || !isValidEmail || !isValidPasscode}
                    onClick={() => login()}
                >
                    {loading ? (
                        <>
                            <Trans>Connecting</Trans>
                            <LoadingIcon className="size-[18px] text-primaryBottom" />
                        </>
                    ) : (
                        <Trans>Connect</Trans>
                    )}
                </ActionButton>
                {loading ? (
                    <p className="-mt-3 text-center text-xs text-second">
                        <Trans>Setting up your account. This can take a few seconds.</Trans>
                    </p>
                ) : null}
            </div>
        </form>
    );
}
