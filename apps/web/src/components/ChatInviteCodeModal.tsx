'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { ArrowRightIcon } from '@dimensiondev/icons/ArrowRightIcon';
import { KeyIcon } from '@dimensiondev/icons/KeyIcon';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { QuestionCircleIcon } from '@dimensiondev/icons/QuestionCircleIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { type FormEvent, memo, useId, useState } from 'react';

import { queryClient } from '#/configs/queryClient.js';
import { CHAT_INVITE_CODE_MAX_LENGTH, normalizeChatInviteCode } from '#/helpers/chatAccess.js';
import { enqueueErrorMessage, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { CHAT_ACCESS_QUERY_KEY } from '#/hooks/useIsChatWhitelisted.js';
import { joinChatWaitlist, redeemChatInviteCode } from '#/libs/ChatAccessApi.js';

interface ChatInviteCodeModalProps {
    fireflyUID: string | undefined;
}

export const ChatInviteCodeModal = memo(function ChatInviteCodeModal({ fireflyUID }: ChatInviteCodeModalProps) {
    const { t } = useLingui();
    const titleId = useId();
    const [code, setCode] = useState('');
    const normalizedCode = normalizeChatInviteCode(code);

    const [{ loading: verifying }, redeem] = useAsyncFn(async () => {
        try {
            const { redeemed } = await redeemChatInviteCode(normalizedCode);
            if (!redeemed) {
                setCode('');
                enqueueErrorMessage(t`Invalid or expired invite code. Please try again.`, { noReport: true });
                return;
            }
            enqueueSuccessMessage(t`🎉 Access unlocked!`);
            queryClient.setQueryData([CHAT_ACCESS_QUERY_KEY, fireflyUID], true);
        } catch (error) {
            enqueueErrorMessage(t`Failed to verify the invite code.`, { error });
        }
    }, [normalizedCode, fireflyUID, t]);

    const [{ loading: joining }, join] = useAsyncFn(async () => {
        try {
            const { joined } = await joinChatWaitlist();
            if (joined) enqueueSuccessMessage(t`You're on the waitlist!`);
            else enqueueWarningMessage(t`You are on the waitlist.`);
        } catch (error) {
            enqueueErrorMessage(t`Failed to join the waitlist.`, { error });
        }
    }, [t]);

    const disabled = !normalizedCode || verifying;

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (disabled) return;
        void redeem();
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            if (text.trim()) setCode(text.trim().slice(0, CHAT_INVITE_CODE_MAX_LENGTH));
        } catch {
            // Clipboard access denied; the user can still type the code.
        }
    };

    return (
        <div
            role="dialog"
            aria-labelledby={titleId}
            className="w-full max-w-[448px] rounded-3xl border border-[#cbd1d7] bg-[#f6f8fa] px-4 pb-5 pt-7 text-center shadow-[0_20px_50px_0_rgba(147,112,219,0.18),0_4px_16px_0_rgba(0,0,0,0.06)] backdrop-blur-[20px] dark:border-line dark:bg-thirdBottom sm:px-7"
        >
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-[rgba(233,213,255,0.6)] bg-[linear-gradient(45deg,rgba(168,85,247,0.15),rgba(99,102,241,0.15))] text-[#7e22ce] shadow-[inset_0_2px_4px_0_rgba(0,0,0,0.05)]">
                <LockIcon width={24} height={24} aria-hidden />
            </div>
            <div className="mx-auto mt-4 flex w-fit items-center gap-1.5 rounded-full border border-[rgba(233,213,255,0.5)] bg-[rgba(243,232,255,0.7)] px-3 py-1 text-xs font-medium leading-4 text-[#6b21a8] dark:bg-[rgba(147,51,234,0.15)] dark:text-[#d8b4fe]">
                <span className="size-1.5 rounded-full bg-[#9333ea]" aria-hidden />
                <Trans>Closed Alpha · Invite-Only</Trans>
            </div>
            <h2 id={titleId} className="mt-3.5 text-2xl font-bold leading-8 tracking-[-0.6px] text-main">
                <Trans>Firefly AI Early Access</Trans>
            </h2>
            <p className="mx-auto mt-2 max-w-[340px] text-sm font-medium leading-[22.75px] text-second">
                <Trans>
                    Access is currently limited. Enter your invite code to unlock Web3 AI search and on-chain analytics.
                </Trans>
            </p>
            <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
                <div className="flex items-center rounded-2xl border border-[rgba(233,213,255,0.8)] bg-primaryBottom px-[15px] py-[7px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] focus-within:border-[#a855f7]">
                    <span className="shrink-0 pr-2">
                        <KeyIcon width={20} height={20} className="text-[#868f97]" aria-hidden />
                    </span>
                    <input
                        autoFocus
                        value={code}
                        maxLength={CHAT_INVITE_CODE_MAX_LENGTH}
                        autoComplete="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        aria-label={t`Invite code`}
                        placeholder={t`Enter invite code here`}
                        className="min-w-0 flex-1 border-none bg-transparent px-3 py-[11px] text-sm tracking-[0.7px] text-main outline-none placeholder:text-third focus:ring-0"
                        onChange={(event) => setCode(event.target.value)}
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
                    disabled={disabled}
                    className={cn(
                        'flex h-11 w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium leading-5 text-white',
                        normalizedCode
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
                            <Trans>Unlock Access</Trans>
                            <ArrowRightIcon variant="filled" width={14} height={14} aria-hidden />
                        </>
                    )}
                </button>
            </form>
            <div className="mt-6 flex flex-col items-center gap-2 border-t border-line pt-4">
                <button
                    type="button"
                    disabled={joining}
                    className="flex items-center gap-1 text-xs font-medium leading-4 text-main"
                    onClick={() => void join()}
                >
                    {joining ? (
                        <>
                            <LoadingIcon size="sm" className="text-[#9333ea]" />
                            <span className="text-[#9333ea]">
                                <Trans>Joining the waitlist...</Trans>
                            </span>
                        </>
                    ) : (
                        <>
                            <QuestionCircleIcon
                                variant="filled"
                                width={14}
                                height={14}
                                className="shrink-0 text-[#868f97]"
                                aria-hidden
                            />
                            <span>
                                <Trans>
                                    Don&apos;t have an invite code?{' '}
                                    <span className="text-[#9333ea]">Join the waitlist</span>
                                </Trans>
                            </span>
                        </>
                    )}
                </button>
                <p className="text-caption font-medium leading-[16.5px] text-second">
                    <Trans>Each invite code can only be redeemed once.</Trans>
                </p>
            </div>
        </div>
    );
});
