'use client';

import AppleIcon from '@dimensiondev/assets/apple-small.svg';
import GoogleIcon from '@dimensiondev/assets/google-small.svg';
import { MailIcon } from '@dimensiondev/icons/MailIcon';
import { QrcodeIcon } from '@dimensiondev/icons/QrcodeIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo } from 'react';

import { ActionButton } from '#/ActionButton.js';

export type SignInCardOption = 'google' | 'apple' | 'email';

/** Default ActionButton is a fixed 40px. Let these grow with vertical padding so they are less flat. */
const OPTION_BUTTON_CLASS_NAME = 'h-auto gap-2 py-1';

export interface SignInCardProps {
    onGoogle: () => void;
    onApple: () => void;
    onEmail: () => void;
    onScanApp: () => void;
    onMoreOptions: () => void;
    /** The option whose sign-in is in flight; its button shows a spinner. */
    loadingOption?: SignInCardOption;
    className?: string;
}

/**
 * X-style "Log in or sign up" card for signed-out visitors. Presentational only: the app wires
 * each callback to its own sign-in flow.
 */
export const SignInCard = memo(function SignInCard({
    onGoogle,
    onApple,
    onEmail,
    onScanApp,
    onMoreOptions,
    loadingOption,
    className,
}: SignInCardProps) {
    return (
        <section className={cn('border-line flex flex-col gap-4 rounded-2xl border p-4', className)}>
            <div className="flex flex-col gap-1">
                <h2 className="text-main text-xl font-bold">
                    <Trans>Log in or sign up for Firefly</Trans>
                </h2>
                <p className="text-second text-sm">
                    <Trans>See what&apos;s happening in Web3 and join the conversation</Trans>
                </p>
            </div>
            <div className="flex flex-col gap-3">
                <ActionButton
                    className={OPTION_BUTTON_CLASS_NAME}
                    loading={loadingOption === 'google'}
                    onClick={onGoogle}
                >
                    <GoogleIcon width={20} height={20} />
                    <Trans>Continue with Google</Trans>
                </ActionButton>
                <ActionButton
                    className={OPTION_BUTTON_CLASS_NAME}
                    variant="secondary"
                    loading={loadingOption === 'apple'}
                    onClick={onApple}
                >
                    <AppleIcon width={16} height={20} />
                    <Trans>Continue with Apple</Trans>
                </ActionButton>
                <ActionButton
                    className={OPTION_BUTTON_CLASS_NAME}
                    variant="secondary"
                    loading={loadingOption === 'email'}
                    onClick={onEmail}
                >
                    <MailIcon width={20} height={20} />
                    <Trans>Continue with Email</Trans>
                </ActionButton>
                <ActionButton className={OPTION_BUTTON_CLASS_NAME} variant="secondary" onClick={onScanApp}>
                    <QrcodeIcon width={20} height={20} />
                    <Trans>Scan with Firefly App</Trans>
                </ActionButton>
            </div>
            <div className="text-second flex items-center gap-3 text-sm">
                <span className="bg-line h-px flex-1" />
                <Trans>or</Trans>
                <span className="bg-line h-px flex-1" />
            </div>
            <button
                type="button"
                className="text-main self-center text-sm font-bold hover:underline"
                onClick={onMoreOptions}
            >
                <Trans>More sign-in options</Trans>
            </button>
        </section>
    );
});
