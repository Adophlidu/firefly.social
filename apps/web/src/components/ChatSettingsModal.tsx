'use client';

import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { type ComponentProps, memo } from 'react';

import { ChatSettingsContent } from '#/components/ChatSettingsPage.js';

interface ChatSettingsModalProps extends Omit<ComponentProps<typeof ChatSettingsContent>, 'className'> {
    open: boolean;
    onClose: () => void;
}

/** Settings over an open thread, so changing one doesn't leave the conversation. */
export const ChatSettingsModal = memo(function ChatSettingsModal({
    open,
    onClose,
    ...content
}: ChatSettingsModalProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={<Trans>Settings</Trans>}
            enableClose
            className="w-[880px] max-w-[calc(100vw-32px)]"
            panelClassName="p-0"
        >
            <ChatSettingsContent {...content} className="h-[70dvh] md:h-[560px]" />
        </Modal>
    );
});
