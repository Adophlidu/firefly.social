'use client';

import { Modal } from '@dimensiondev/ui/Modal';
import { memo, useState } from 'react';

export const ModalDemo = memo(function ModalDemo() {
    const [open, setOpen] = useState(false);
    return (
        <>
            <button
                type="button"
                className="rounded-lg border border-line px-4 py-2 text-sm font-medium"
                onClick={() => setOpen(true)}
            >
                Open
            </button>
            <Modal
                open={open}
                onClose={() => setOpen(false)}
                title="Confirm action"
                enableClose
                closeTooltip="Close"
                size="xs"
                disableDialogClose={false}
            >
                <div className="p-4 text-sm text-second">Are you sure you want to continue? This cannot be undone.</div>
            </Modal>
        </>
    );
});
