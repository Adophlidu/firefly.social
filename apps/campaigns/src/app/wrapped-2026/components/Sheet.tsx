'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { memo, type ReactNode, useRef } from 'react';

interface Props {
    open: boolean;
    title: string;
    description?: string;
    children: ReactNode;
    onClose: () => void;
}

/** Bottom sheet inside the phone frame, so it is rendered in place instead of in a portal. */
export const Sheet = memo(function Sheet({ open, title, description, children, onClose }: Props) {
    const openerRef = useRef<Element | null>(null);

    return (
        <Dialog.Root open={open} onOpenChange={(value) => (value ? undefined : onClose())}>
            <Dialog.Overlay className="modal-mask" />
            <Dialog.Content
                className="sheet"
                {...(description ? undefined : { 'aria-describedby': undefined })}
                // There is no Dialog.Trigger, so hand focus back to the button that opened the sheet.
                onOpenAutoFocus={() => {
                    openerRef.current = document.activeElement;
                }}
                onCloseAutoFocus={(event) => {
                    event.preventDefault();
                    if (openerRef.current instanceof HTMLElement) openerRef.current.focus({ preventScroll: true });
                }}
            >
                <div className="grab" />
                <Dialog.Title asChild>
                    <h3>{title}</h3>
                </Dialog.Title>
                {description ? (
                    <Dialog.Description asChild>
                        <div className="sub2">{description}</div>
                    </Dialog.Description>
                ) : null}
                {children}
            </Dialog.Content>
        </Dialog.Root>
    );
});
