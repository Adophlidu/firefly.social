'use client';

import { useAsyncFn } from '@dimensiondev/hooks/useAsyncFn';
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

/** The access gate for accounts that do not yet have a Firefly AI grant. */
export const ChatInviteCodeModal = memo(function ChatInviteCodeModal() {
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
            <h2 id={titleId} className="text-2xl font-bold leading-8 tracking-[-0.6px] text-main">
                <Trans>Firefly AI Early Access</Trans>
            </h2>
            <p className="mx-auto mt-3.5 max-w-[340px] text-sm font-medium leading-[22.75px] text-second">
                <Trans>
                    Access is currently limited. Enter your invite code to unlock Web3 AI search and on-chain analytics.
                </Trans>
            </p>
            <ChatInviteCodeForm
                className="mt-6"
                submitLabel={<Trans>Unlock Access</Trans>}
                // The refetched quota opens the gate.
                onRedeemed={() => enqueueSuccessMessage(t`🎉 Access unlocked!`)}
            />
            <div className="mt-6 flex flex-col items-center border-t border-line pt-4">
                <p className="text-xs font-medium leading-4 text-main">
                    {joining ? (
                        <span className="inline-flex items-center gap-1 text-[#9333ea]">
                            <LoadingIcon size="sm" />
                            <Trans>Joining the waitlist...</Trans>
                        </span>
                    ) : (
                        <Trans>
                            Don&apos;t have an invite code?{' '}
                            <button type="button" className="text-[#9333ea]" onClick={() => void join()}>
                                Join the waitlist
                            </button>
                        </Trans>
                    )}
                </p>
            </div>
        </div>
    );
});
