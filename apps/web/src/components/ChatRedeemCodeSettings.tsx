'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { ChatInviteCodeForm } from '#/components/ChatInviteCodeForm.js';
import { enqueueInfoMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';

interface ChatRedeemCodeSettingsProps {
    onBack: () => void;
}

/** Usage settings' Redeem Code sub-page: tops up the AI usage of a user who already has access. */
export const ChatRedeemCodeSettings = memo(function ChatRedeemCodeSettings({ onBack }: ChatRedeemCodeSettingsProps) {
    const { t } = useLingui();

    return (
        <>
            <div className="-ml-2 flex items-center gap-1">
                <IconButton icon={ArrowLeftIcon} label={t`Back`} onClick={onBack} />
                <h3 className="text-base font-bold text-main">
                    <Trans>Redeem Code</Trans>
                </h3>
            </div>
            <p className="pb-4 pt-1 text-sm text-second">
                <Trans>Enter an invite code to add more AI usage.</Trans>
            </p>
            <ChatInviteCodeForm
                inline
                submitLabel={<Trans>Redeem</Trans>}
                onRedeemed={(result) => {
                    if (result.alreadyRedeemed) enqueueInfoMessage(t`You have already redeemed this invite code.`);
                    else enqueueSuccessMessage(t`Invite code redeemed.`);
                    onBack();
                }}
            />
        </>
    );
});
