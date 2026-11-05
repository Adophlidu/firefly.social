'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
import { LockIcon } from '@dimensiondev/icons/LockIcon';
import { LoadingIcon } from '@dimensiondev/ui/LoadingIcon';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useId } from 'react';

import { ChatInviteCodeForm } from '#/components/ChatInviteCodeForm.js';
import { AiWhitelistStatus } from '#/helpers/aiQuota.js';
import { enqueueErrorMessage, enqueueSuccessMessage, enqueueWarningMessage } from '#/helpers/enqueueMessage.js';
import { invalidateAiQuota } from '#/hooks/useChatAccess.js';
import { getAiWhitelistStatus, joinAiWhitelist } from '#/providers/firefly/agent/AiQuotaApi.js';

/** The frosted card shared by the chat access gate's dialogs. */
export const CHAT_GATE_CARD_CLASS_NAME =
    'w-full max-w-[448px] rounded-3xl border border-[#cbd1d7] bg-[#f6f8fa] px-4 pb-5 pt-7 text-center shadow-[0_20px_50px_0_rgba(147,112,219,0.18),0_4px_16px_0_rgba(0,0,0,0.06)] backdrop-blur-[20px] dark:border-line dark:bg-thirdBottom sm:px-7';

interface ChatInviteCodeModalProps {
    /** Shown above the form, e.g. why the code in the link could not be redeemed. */
    notice?: string;
    /** Runs after a successful redemption; the quota is already refetched. */
    onRedeemed?: () => void;
    /** Lets a user who already has access leave without redeeming. */
    onSkip?: () => void;
}

export const ChatInviteCodeModal = memo(function ChatInviteCodeModal({
    notice,
    onRedeemed,
    onSkip,
}: ChatInviteCodeModalProps) {
    const { t } = useLingui();
    const titleId = useId();
    const [{ loading: joining }, join] = useAsyncFn(async () => {
        try {
            // Join answers the same for a new and a repeat application, so read the status first.
            const { status } = await getAiWhitelistStatus();
            switch (status) {
                case null:
                    await joinAiWhitelist();
                    enqueueSuccessMessage(t`You're on the waitlist!`);
                    break;
                case AiWhitelistStatus.Pending:
                    enqueueWarningMessage(t`You are on the waitlist.`);
                    break;
                case AiWhitelistStatus.Approved:
                    // The refetched quota opens the gate.
                    await invalidateAiQuota();
                    enqueueSuccessMessage(t`Your waitlist application has been approved.`);
                    break;
                case AiWhitelistStatus.Rejected:
                    enqueueWarningMessage(t`Your waitlist application was not approved.`);
                    break;
            }
        } catch (error) {
            enqueueErrorMessage(t`Failed to join the waitlist.`, { error });
        }
    }, [t]);

    return (
        <div role="dialog" aria-labelledby={titleId} className={CHAT_GATE_CARD_CLASS_NAME}>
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
            {notice ? (
                <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm font-medium text-danger">
                    {notice}
                </p>
            ) : null}
            <ChatInviteCodeForm
                className={notice ? 'mt-4' : 'mt-6'}
                submitLabel={<Trans>Unlock Access</Trans>}
                // The refetched quota opens the gate.
                onRedeemed={() => {
                    enqueueSuccessMessage(t`🎉 Access unlocked!`);
                    onRedeemed?.();
                }}
            />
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
                        <span>
                            <Trans>
                                Don&apos;t have an invite code?{' '}
                                <span className="text-[#9333ea]">Join the waitlist</span>
                            </Trans>
                        </span>
                    )}
                </button>
                <p className="text-caption font-medium leading-[16.5px] text-second">
                    <Trans>Each invite code can only be redeemed once.</Trans>
                </p>
                {onSkip ? (
                    <button type="button" className="text-xs font-medium leading-4 text-second" onClick={onSkip}>
                        <Trans>Skip for now</Trans>
                    </button>
                ) : null}
            </div>
        </div>
    );
});
