'use client';

import { ActionButton } from '@dimensiondev/ui/ActionButton';
import { Modal } from '@dimensiondev/ui/Modal';
import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { ModalFooter } from '@dimensiondev/ui/ModalFooter';
import { ModalHeader } from '@dimensiondev/ui/ModalHeader';
import { ModalPanel } from '@dimensiondev/ui/ModalPanel';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { memo, useState } from 'react';

/** A Modal without `title` renders its children as they are, so the parts are composed by hand. */
export const ModalCompositionDemo = memo(function ModalCompositionDemo() {
    const [open, setOpen] = useState(false);
    const close = () => setOpen(false);
    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-secondaryLine px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <Modal open={open} onClose={close} disableDialogClose={false}>
                <ModalPanel size="sm">
                    <ModalHeader>
                        <ModalTitle enableClose onClose={close}>
                            Delete draft
                        </ModalTitle>
                    </ModalHeader>
                    <ModalBody>
                        <p className="text-sm text-second">This draft and its attachments will be removed for good.</p>
                    </ModalBody>
                    <ModalFooter>
                        <ActionButton
                            variant="secondary"
                            className="md:w-auto md:min-w-24 md:flex-none"
                            onClick={close}
                        >
                            Cancel
                        </ActionButton>
                        <ActionButton variant="danger" className="md:w-auto md:min-w-24 md:flex-none" onClick={close}>
                            Delete
                        </ActionButton>
                    </ModalFooter>
                </ModalPanel>
            </Modal>
        </>
    );
});
