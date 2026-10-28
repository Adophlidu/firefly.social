'use client';

import { Modal } from '@dimensiondev/ui/Modal';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo } from 'react';

import { ChatInviteCodeForm } from '#/components/ChatInviteCodeForm.js';
import { enqueueInfoMessage, enqueueSuccessMessage } from '#/helpers/enqueueMessage.js';

interface ChatRedeemCodeModalProps {
    open: boolean;
    onClose: () => void;
}

/** Chat settings' Redeem Code: tops up the AI usage of a user who already has access. */
export const ChatRedeemCodeModal = memo(function ChatRedeemCodeModal({ open, onClose }: ChatRedeemCodeModalProps) {
    const { t } = useLingui();

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={<Trans>Redeem Code</Trans>}
            enableClose
            size="sm"
            className="max-w-[calc(100vw-32px)]"
        >
            <p className="mb-4 text-sm font-medium text-second">
                <Trans>Enter an invite code to add more AI usage.</Trans>
            </p>
            <ChatInviteCodeForm
                submitLabel={<Trans>Redeem</Trans>}
                onRedeemed={(result) => {
                    if (result.alreadyRedeemed) enqueueInfoMessage(t`You have already redeemed this invite code.`);
                    else enqueueSuccessMessage(t`Invite code redeemed.`);
                    onClose();
                }}
            />
        </Modal>
    );
});
