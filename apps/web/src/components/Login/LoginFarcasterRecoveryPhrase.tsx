'use client';

import { AlertCircleIcon } from '@dimensiondev/icons/AlertCircleIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans, useLingui } from '@lingui/react/macro';
import { type FormEvent, memo, useState } from 'react';

const MNEMONIC_WORD_COUNTS = [12, 15, 18, 21, 24];

interface LoginFarcasterRecoveryPhraseProps {
    loading: boolean;
    onSubmit: (mnemonic: string) => void;
}

export const LoginFarcasterRecoveryPhrase = memo(function LoginFarcasterRecoveryPhrase({
    loading,
    onSubmit,
}: LoginFarcasterRecoveryPhraseProps) {
    const { t } = useLingui();
    const [mnemonic, setMnemonic] = useState('');

    const words = mnemonic.trim().split(/\s+/).filter(Boolean);
    const disabled = !MNEMONIC_WORD_COUNTS.includes(words.length);

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        if (disabled || loading) return;
        onSubmit(words.join(' '));
    };

    return (
        <form
            className="box-border flex flex-col gap-4 rounded-xl p-6 pt-0 md:w-[500px]"
            onSubmit={handleSubmit}
            autoComplete="off"
        >
            <p className="text-left text-xs leading-4 text-second">
                <Trans>Enter the recovery phrase of your Farcaster account, with words separated by spaces.</Trans>
            </p>
            <textarea
                // 16px on phones so iOS Safari does not zoom in on focus (#11829 SU8)
                className="h-32 w-full resize-none rounded-xl border border-fieldBorder bg-lightBg p-3 text-base text-main ring-highlight placeholder:text-secondary focus:bg-bottom focus:outline-0 focus:ring-1 dark:text-input md:text-sm"
                value={mnemonic}
                onChange={(event) => setMnemonic(event.target.value)}
                placeholder={t`Recovery phrase`}
                aria-label={t`Recovery phrase`}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                disabled={loading}
            />
            <p className="text-left text-xs leading-4 text-danger">
                <AlertCircleIcon width={16} height={16} className="mr-1 inline-block align-[-4px]" />
                <Trans>Anyone with your recovery phrase can take over your Farcaster account.</Trans>
            </p>
            <ActionButton
                type="submit"
                className="flex-none"
                disabled={disabled}
                loading={loading}
                onlyLoading
                aria-label={t`Sign in`}
            >
                <Trans>Sign in</Trans>
            </ActionButton>
        </form>
    );
});
