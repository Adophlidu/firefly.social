'use client';

import { AsyncStatus, Source } from '@dimensiondev/enums';
import { useAbortController } from '@dimensiondev/hooks/useAbortController';
import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { Field, FieldDescription, FieldError, FieldLabel, useField } from '@dimensiondev/ui/Field';
import { formInputClassName } from '@dimensiondev/ui/FormInput';
import { cn } from '@dimensiondev/utils/cn';
import { AbortError, ForbiddenError } from '@dimensiondev/utils/error';
import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import { type ComponentProps, type FormEvent, type ReactNode, useRef, useState } from 'react';

import { useSendPasscode } from '#/components/Login/hooks/useSendPasscode.js';
import { FireflyAlreadyBoundError } from '#/constants/error.js';
import { EMAIL_REGEX } from '#/constants/regexp.js';
import { openBindConflictModal } from '#/controllers/openBindConflictModal.js';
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

const PASSCODE_REGEX = /^\d{6}$/;

async function loginEmail(
    createAccount: () => Promise<Account>,
    {
        email,
        setAsyncStatus,
        onConnected,
        ...options
    }: Omit<AccountOptions, 'source'> & {
        email?: string;
        setAsyncStatus: (source: Source.Email, status: AsyncStatus) => void;
        onConnected: () => void;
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
        onConnected();
    } catch (error) {
        if (AbortError.is(error)) return;
        if (error instanceof ForbiddenError) {
            enqueueForbiddenMessage();
            return;
        }
        if (error instanceof FireflyAlreadyBoundError) {
            closeLoginModal();
            openBindConflictModal({
                source: Source.Email,
                accountLabel: email || undefined,
            });
            return;
        }
        if (error instanceof Error) {
            enqueueMessageFromError(error, <Trans>Connection failed. {error.message}</Trans>);
            return;
        }
        throw error;
    }
}

interface IconTextFieldProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'ref'> {
    icon: ReactNode;
    value: string;
    onValueChange: (value: string) => void;
    /** the field shows a description that the input should be described by */
    described?: boolean;
}

/** A standard fill-only text field with a leading icon and a clear button, wired to the surrounding Field. */
function IconTextField({ icon, value, onValueChange, described, ...props }: IconTextFieldProps) {
    const { id, descriptionId, errorId, invalid } = useField();
    const inputRef = useRef<HTMLInputElement>(null);
    const describedBy = [described ? descriptionId : undefined, invalid ? errorId : undefined]
        .filter(Boolean)
        .join(' ');

    return (
        <div
            className={formInputClassName({
                error: invalid,
                className: 'group flex items-center gap-2 px-3 focus-within:ring-2 focus-within:ring-highlight',
            })}
        >
            {icon}
            <input
                {...props}
                ref={inputRef}
                id={id}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy || undefined}
                className="min-w-0 flex-1 border-none bg-transparent p-0 text-base text-main outline-none placeholder:text-secondary focus:ring-0"
                value={value}
                onChange={(ev) => onValueChange(ev.currentTarget.value)}
            />
            {value && !props.disabled ? (
                <ClearButton
                    type="button"
                    className="hidden shrink-0 group-focus-within:inline-flex group-hover:inline-flex"
                    IconProps={{ className: 'group-hover:text-highlight group-focus-within:text-highlight' }}
                    size="sm"
                    onClick={() => {
                        onValueChange('');
                        inputRef.current?.focus();
                    }}
                />
            ) : null}
        </div>
    );
}

/**
 * Email login in two steps: the address first, then, once a passcode is on its way,
 * the six-digit code. Errors show inline under the field they belong to.
 */
interface LoginEmailProps {
    /** Runs once the email is connected; closes the login modal by default. */
    onConnected?: () => void;
    /** layout overrides for a host other than the login modal */
    className?: string;
}

export function LoginEmail({ onConnected = closeLoginModal, className }: LoginEmailProps) {
    const controller = useAbortController();
    const { setAsyncStatus } = useGlobalState();
    const { sending, secondsLeft, send } = useSendPasscode();

    const [step, setStep] = useState<'email' | 'passcode'>('email');
    const [email, setEmail] = useState('');
    const [passcode, setPasscode] = useState('');
    // errors show once the field has been left or submitted, not on the first keystroke
    const [emailTouched, setEmailTouched] = useState(false);
    const [passcodeTouched, setPasscodeTouched] = useState(false);

    const isValidEmail = EMAIL_REGEX.test(email);
    const isValidPasscode = PASSCODE_REGEX.test(passcode);
    const emailError = emailTouched && !isValidEmail ? t`Enter a valid email address, like name@example.com` : null;
    const passcodeError = passcodeTouched && !isValidPasscode ? t`Enter the 6-digit code from the email` : null;

    const [{ loading }, login] = useAsyncFn(async () => {
        controller.current.renew();
        await loginEmail(() => createAccountByPasscode(email, passcode), {
            email,
            setAsyncStatus,
            signal: controller.current.signal,
            onConnected,
        });
    }, [controller, email, passcode, setAsyncStatus, onConnected]);

    const sendCode = async () => {
        if (await send(email)) setStep('passcode');
    };

    const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
        ev.preventDefault();
        if (step === 'email') {
            setEmailTouched(true);
            if (isValidEmail) void sendCode();
            return;
        }
        setPasscodeTouched(true);
        if (isValidPasscode) void login();
    };

    return (
        <form
            className={cn('box-border flex w-[452px] flex-col gap-5 px-6 pb-6 max-md:w-full', className)}
            noValidate
            onSubmit={onSubmit}
        >
            {step === 'email' ? (
                <>
                    <p className="text-center text-sm text-second">
                        <Trans>
                            Enter your email address below, and we’ll send a one-time passcode to confirm your address
                        </Trans>
                    </p>
                    <Field invalid={!!emailError} className="text-left">
                        <FieldLabel>
                            <Trans>Email</Trans>
                        </FieldLabel>
                        <IconTextField
                            icon={<MailIcon width={18} height={18} className="shrink-0 text-second" />}
                            disabled={sending}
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
                            value={email}
                            onValueChange={setEmail}
                            onBlur={() => {
                                if (email) setEmailTouched(true);
                            }}
                        />
                        <FieldError>{emailError}</FieldError>
                    </Field>
                    <ActionButton type="submit" size="lg" className="flex-none" loading={sending}>
                        <Trans>Send code</Trans>
                    </ActionButton>
                </>
            ) : (
                <>
                    <Field invalid={!!passcodeError} className="text-left">
                        <FieldLabel>
                            <Trans>One-time passcode</Trans>
                        </FieldLabel>
                        <FieldDescription>
                            <Trans>
                                We sent a code to {email}. It can take up to a minute to arrive; check your spam folder
                                if you don’t see it.
                            </Trans>
                        </FieldDescription>
                        <IconTextField
                            icon={<LockIcon width={18} height={18} className="shrink-0 text-second" />}
                            disabled={loading}
                            described
                            // The six-digit code: visible, number pad, and one-time-code so iOS can
                            // offer it from Mail or Messages (#11829 SU9).
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={6}
                            name="one-time-code"
                            autoFocus
                            autoComplete="one-time-code"
                            spellCheck="false"
                            placeholder={t`6-digit code`}
                            value={passcode}
                            onValueChange={(value) => setPasscode(value.replace(/\D/g, ''))}
                            onBlur={() => {
                                if (passcode) setPasscodeTouched(true);
                            }}
                        />
                        <FieldError>{passcodeError}</FieldError>
                    </Field>
                    <ActionButton type="submit" size="lg" className="flex-none" loading={loading}>
                        {loading ? <Trans>Connecting</Trans> : <Trans>Connect</Trans>}
                    </ActionButton>
                    {loading ? (
                        <p className="-mt-3 text-center text-xs text-second">
                            <Trans>Setting up your account. This can take a few seconds.</Trans>
                        </p>
                    ) : (
                        <div className="flex gap-3">
                            <ActionButton
                                variant="secondary"
                                onClick={() => {
                                    setPasscode('');
                                    setPasscodeTouched(false);
                                    setStep('email');
                                }}
                            >
                                <Trans>Change email</Trans>
                            </ActionButton>
                            <ActionButton
                                variant="secondary"
                                loading={sending}
                                disabled={secondsLeft > 0}
                                onClick={() => send(email)}
                            >
                                {secondsLeft > 0 ? <Trans>Resend in {secondsLeft}s</Trans> : <Trans>Resend code</Trans>}
                            </ActionButton>
                        </div>
                    )}
                </>
            )}
        </form>
    );
}
