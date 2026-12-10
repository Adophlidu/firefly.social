'use client';

import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { ClickableButton } from '@dimensiondev/ui/ClickableButton';
import { formInputClassName } from '@dimensiondev/ui/FormInput';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { type ChangeEvent, type FormEvent, memo, type ReactNode, useState } from 'react';

import {
    AI_REDEEM_CODE_LENGTH,
    type AiRedeemResult,
    isValidAiRedeemCode,
    normalizeAiRedeemCode,
} from '#/helpers/aiQuota.js';
import { useRedeemAiCode } from '#/hooks/useRedeemAiCode.js';

interface ChatInviteCodeFormProps {
    submitLabel: ReactNode;
    /** Runs after a successful (first or repeat) redemption; the quota is already refetched. */
    onRedeemed: (result: AiRedeemResult) => void;
    /**
     * `gate`: the access gate's branded card, button under the input.
     * `settings`: the standard text field and ActionButton on one row.
     */
    variant?: 'gate' | 'settings';
    /** Accessible name of the input; defaults to the access gate's "Invite code". */
    inputLabel?: string;
    /** Defaults to the access gate's invite code placeholder. */
    placeholder?: string;
    className?: string;
}

/** Code input with PASTE and the submit button, shared by the access gate and the settings redeem page. */
export const ChatInviteCodeForm = memo(function ChatInviteCodeForm({
    submitLabel,
    onRedeemed,
    variant = 'gate',
    inputLabel,
    placeholder,
    className,
}: ChatInviteCodeFormProps) {
    const { t } = useLingui();
    const [code, setCode] = useState('');
    const normalizedCode = normalizeAiRedeemCode(code);
    const [{ loading: verifying }, redeemCode] = useRedeemAiCode();
    const isValid = isValidAiRedeemCode(normalizedCode);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!isValid || verifying) return;
        const outcome = await redeemCode(normalizedCode);
        if (!outcome.ok) {
            // Invalid/expired codes clear so the user can retry; other failures keep the value.
            if (outcome.clearInput) setCode('');
            return;
        }
        setCode('');
        onRedeemed(outcome.result);
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            const pasted = normalizeAiRedeemCode(text);
            if (pasted) setCode(pasted.slice(0, AI_REDEEM_CODE_LENGTH));
        } catch {
            // Clipboard access denied; the user can still type the code.
        }
    };

    const inputProps = {
        autoFocus: true,
        value: code,
        maxLength: AI_REDEEM_CODE_LENGTH,
        autoComplete: 'off',
        autoCapitalize: 'off',
        spellCheck: false,
        'aria-label': inputLabel ?? t`Invite code`,
        placeholder: placeholder ?? t`Enter invite code here`,
        onChange: (event: ChangeEvent<HTMLInputElement>) => setCode(event.target.value),
    } as const;

    if (variant === 'settings') {
        return (
            <form className={cn('flex items-center gap-2', className)} onSubmit={(event) => void handleSubmit(event)}>
                <label
                    className={formInputClassName({
                        className:
                            'flex min-w-0 flex-1 items-center gap-2 pr-2 focus-within:ring-2 focus-within:ring-highlight',
                    })}
                >
                    <KeyIcon width={20} height={20} className="shrink-0 text-second" aria-hidden />
                    <input
                        {...inputProps}
                        className="min-w-0 flex-1 border-none bg-transparent p-0 text-base text-main outline-none placeholder:text-secondary focus:ring-0"
                    />
                    <ClickableButton
                        type="button"
                        className="shrink-0 rounded-md px-2 py-1 text-xs font-bold text-highlight hover:bg-line"
                        onClick={() => void handlePaste()}
                    >
                        <Trans>PASTE</Trans>
                    </ClickableButton>
                </label>
                <ActionButton
                    type="submit"
                    size="lg"
                    className="w-auto flex-none"
                    disabled={!isValid}
                    loading={verifying}
                >
                    {submitLabel}
                </ActionButton>
            </form>
        );
    }

    return (
        <form className={cn('flex flex-col gap-4', className)} onSubmit={(event) => void handleSubmit(event)}>
            <div className="group flex items-center rounded-2xl border border-[rgba(233,213,255,0.8)] bg-primaryBottom px-[15px] py-[7px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] focus-within:border-[#a855f7]">
                <span className="shrink-0 pr-2">
                    <KeyIcon
                        width={20}
                        height={20}
                        className="text-main transition-colors group-focus-within:text-fireflyBrand"
                        aria-hidden
                    />
                </span>
                <input
                    {...inputProps}
                    className="min-w-0 flex-1 border-none bg-transparent px-0 py-[11px] text-base tracking-[0.7px] text-main outline-none placeholder:text-third focus:ring-0 md:text-sm"
                />
                <button
                    type="button"
                    className="shrink-0 rounded-md px-2 py-1 text-xs font-medium leading-4 text-[#9333ea] hover:bg-[rgba(147,51,234,0.08)]"
                    onClick={() => void handlePaste()}
                >
                    <Trans>PASTE</Trans>
                </button>
            </div>
            <button
                type="submit"
                disabled={!isValid || verifying}
                className={cn(
                    'flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium leading-5 text-white',
                    isValid
                        ? 'bg-[linear-gradient(90deg,#9333ea,#4f46e5)] shadow-[0_4px_6px_-1px_rgba(168,85,247,0.25),0_2px_4px_-2px_rgba(168,85,247,0.25)]'
                        : 'cursor-not-allowed bg-[#b0b7bf] dark:bg-third',
                )}
            >
                {verifying ? (
                    <>
                        <LoadingIcon size="sm" className="text-white" />
                        <Trans>Verifying...</Trans>
                    </>
                ) : (
                    <>
                        {submitLabel}
                        <ArrowRightIcon variant="filled" width={14} height={14} aria-hidden />
                    </>
                )}
            </button>
        </form>
    );
});
