'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, useState } from 'react';

import { ChatSettingsRow } from '#/components/ChatSettingsRow.js';
import { openAndWaitForCloseConfirmModal } from '#/controllers/openConfirmModal.js';
import {
    enqueueErrorMessage,
    enqueueInfoMessage,
    enqueueMessageFromError,
    enqueueSuccessMessage,
} from '#/helpers/enqueueMessage.js';
import { type ChatSandboxResetMode, resetChatSandbox } from '#/providers/firefly/agent/ChatSandboxApi.js';
import { EveApiError } from '#/providers/firefly/agent/EveApi.js';

function confirmRestart() {
    return openAndWaitForCloseConfirmModal({
        title: <Trans>Restart computer?</Trans>,
        content: (
            <p className="text-medium text-main">
                <Trans>Running tasks will be stopped. Your files are kept.</Trans>
            </p>
        ),
        variant: 'normal',
        enableCancelButton: true,
        confirmButtonText: <Trans>Restart</Trans>,
    });
}

async function confirmRebuild() {
    const first = await openAndWaitForCloseConfirmModal({
        title: <Trans>Rebuild computer?</Trans>,
        content: (
            <p className="text-medium text-main">
                <Trans>
                    All files and installed software on your computer will be permanently deleted and can&apos;t be
                    recovered. Save anything you need to the file library first.
                </Trans>
            </p>
        ),
        variant: 'danger',
        enableCancelButton: true,
        confirmButtonText: <Trans>Continue</Trans>,
    });
    if (!first) return false;

    return openAndWaitForCloseConfirmModal({
        title: <Trans>Delete everything on your computer?</Trans>,
        content: (
            <p className="text-medium text-main">
                <Trans>Running tasks will be stopped and you&apos;ll get a brand-new, empty computer.</Trans>
            </p>
        ),
        variant: 'danger',
        enableCancelButton: true,
        confirmButtonText: <Trans>Rebuild</Trans>,
    });
}

/** Computer: restart or rebuild the sandbox the agent shares across all of the user's chats. */
export const ChatComputerSettings = memo(function ChatComputerSettings() {
    const { t } = useLingui();
    const [resetting, setResetting] = useState<ChatSandboxResetMode | null>(null);

    const handleReset = async (mode: ChatSandboxResetMode) => {
        const confirmed = mode === 'restart' ? await confirmRestart() : await confirmRebuild();
        if (!confirmed) return;

        setResetting(mode);
        try {
            const result = await resetChatSandbox(mode);
            if (!result.found) enqueueInfoMessage(t`You don't have a computer yet. Nothing to reset.`);
            else if (result.mode === 'rebuild') enqueueSuccessMessage(t`Computer rebuilt`);
            else enqueueSuccessMessage(t`Computer restarted`);
        } catch (error) {
            if (error instanceof EveApiError && error.status === 502) {
                enqueueErrorMessage(t`Can't reset your computer right now. Try again later.`);
            } else {
                enqueueMessageFromError(error, t`Failed to reset your computer.`);
            }
        } finally {
            setResetting(null);
        }
    };

    return (
        <>
            <h3 className="text-base font-bold text-main">
                <Trans>Computer</Trans>
            </h3>
            <p className="pt-1 text-sm text-second">
                <Trans>
                    Your computer is shared by all your chats. It&apos;s cleared after 30 days without use, so keep
                    important files in the file library.
                </Trans>
            </p>
            <div className="flex flex-col divide-y divide-line">
                <ChatSettingsRow
                    label={<Trans>Restart</Trans>}
                    description={<Trans>Fixes a stuck computer. Running tasks stop; your files are kept.</Trans>}
                >
                    <ActionButton
                        size="sm"
                        variant="secondary"
                        loading={resetting === 'restart'}
                        disabled={resetting !== null}
                        onClick={() => void handleReset('restart')}
                    >
                        <Trans>Restart</Trans>
                    </ActionButton>
                </ChatSettingsRow>
                <ChatSettingsRow
                    label={<Trans>Rebuild</Trans>}
                    description={
                        <Trans>
                            Replaces it with a new computer. Clears a full disk; all files and installed software are
                            deleted.
                        </Trans>
                    }
                >
                    <ActionButton
                        size="sm"
                        variant="danger"
                        loading={resetting === 'rebuild'}
                        disabled={resetting !== null}
                        onClick={() => void handleReset('rebuild')}
                    >
                        <Trans>Rebuild</Trans>
                    </ActionButton>
                </ChatSettingsRow>
            </div>
        </>
    );
});
