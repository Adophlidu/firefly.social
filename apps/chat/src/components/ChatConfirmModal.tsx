'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Modal } from '@dimensiondev/ui/Modal';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface ChatConfirmModalProps {
    open: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: ReactNode;
    description: ReactNode;
    confirmLabel: ReactNode;
    danger?: boolean;
}

export const ChatConfirmModal = memo(function ChatConfirmModal({
    open,
    onClose,
    onConfirm,
    title,
    description,
    confirmLabel,
    danger = false,
}: ChatConfirmModalProps) {
    return (
        <Modal
            open={open}
            onClose={onClose}
            title={title}
            enableClose
            className="w-[320px] max-w-[clamp(386px,90vw,95vw)] bg-bgModal md:w-[355px]"
            panelClassName="contents"
        >
            <div className="flex flex-1 flex-col gap-6 p-6 pt-0">
                <p className="text-medium text-main">{description}</p>
                <div className="flex flex-col-reverse gap-4 md:flex-row md:gap-3">
                    <ActionButton variant="secondary" onClick={onClose}>
                        <Trans>Cancel</Trans>
                    </ActionButton>
                    <ActionButton variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
                        {confirmLabel}
                    </ActionButton>
                </div>
            </div>
        </Modal>
    );
});
