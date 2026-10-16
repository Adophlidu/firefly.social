'use client';

import { WarningTriangleIcon } from '@dimensiondev/icons/WarningTriangleIcon';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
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
            <p className="text-center text-xs leading-4 text-second">
                <Trans>Enter the recovery phrase of your Farcaster account, with words separated by spaces.</Trans>
            </p>
            <textarea
                className="h-32 w-full resize-none rounded-xl border-0 bg-lightBg p-3 text-sm text-main ring-highlight placeholder:text-secondary focus:bg-bottom focus:outline-0 focus:ring-1 dark:text-input"
                value={mnemonic}
                onChange={(event) => setMnemonic(event.target.value)}
                placeholder={t`Recovery phrase`}
                aria-label={t`Recovery phrase`}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                disabled={loading}
            />
            <div className="flex items-start gap-2">
                <WarningTriangleIcon width={16} height={16} className="mt-px shrink-0 text-danger" />
                <p className="text-xs leading-4 text-danger">
                    <Trans>
                        Anyone with your recovery phrase can take over your Farcaster account. Only enter it on
                        firefly.social.
                    </Trans>
                </p>
            </div>
            <ClickableButton
                type="submit"
                className="flex h-[42px] w-full items-center justify-center rounded-full bg-lightMain font-bold text-primaryBottom"
                disabled={disabled}
                loading={loading}
                onlyLoading
                loadingSize={18}
                aria-label={t`Sign in`}
            >
                <Trans>Sign in</Trans>
            </ClickableButton>
        </form>
    );
});
