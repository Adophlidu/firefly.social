'use client';

import { ModalBody } from '@dimensiondev/ui/ModalBody';
import { getServerTopModal, getTopModal, pushModal, subscribeModalStack } from '@dimensiondev/ui/modalStack';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { cn } from '@dimensiondev/utils/cn';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, memo, type MouseEvent, type ReactNode, useEffect, useId, useRef, useSyncExternalStore } from 'react';

function stopPropagation(event: MouseEvent) {
    event.stopPropagation();
}

export interface ModalProps {
    className?: string;
    open: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    onClose: () => void;
    /** Fires once the leave transition has finished and the focus trap has let go. */
    onExited?: () => void;
    onBack?: () => void;
    children?: ReactNode;
    title?: ReactNode;
    /** Rendered at the right end of the title bar. */
    titleActions?: ReactNode;
    enableClose?: boolean;
    enableBack?: boolean;
    enableBackdrop?: boolean;
    /**
     * Close the `onClose` of the dialog.
     * The `onClose` of Dialog will respond to all click events outside the `Dialog.Panel`.
     * Problems may occur when ConfirmModal is in use. Note, this will also close all shortcut keys for close.
     */
    disableDialogClose?: boolean;
    disableBackdropClose?: boolean;
    /**
     * Keep this modal mounted but invisible even when it is the top of the stack.
     * Use when a confirm dialog is deciding whether this modal should stay closed —
     * otherwise the stack uncovers it the moment the confirm closes.
     */
    hidden?: boolean;
    dialogClassName?: string;
    dialogPanelClassName?: string;
    titleClassName?: string;
    panelClassName?: string;
}

export const Modal = memo(function Modal({
    className,
    open,
    onClose,
    onExited,
    onBack,
    children,
    title,
    titleActions,
    size,
    enableClose = false,
    enableBack = false,
    enableBackdrop = true,
    disableDialogClose = true,
    disableBackdropClose = false,
    hidden = false,
    dialogClassName,
    dialogPanelClassName,
    titleClassName,
    panelClassName,
}: ModalProps) {
    const ref = useRef<HTMLDivElement>(null);

    const id = useId();

    useEffect(() => {
        if (!open) return;
        return pushModal(id);
    }, [open, id]);

    // Covered by a modal opened above it: hide this one instead of stacking a second backdrop.
    const topModal = useSyncExternalStore(subscribeModalStack, getTopModal, getServerTopModal);
    const covered = hidden || (open && topModal !== undefined && topModal !== id);

    return (
        <Transition appear show={open} as={Fragment} afterLeave={onExited}>
            <Dialog
                className={cn('z-modal relative', dialogClassName)}
                onClose={disableDialogClose ? () => {} : onClose}
                tabIndex={-1}
            >
                <div
                    className={cn('fixed inset-0 transition-opacity duration-200', {
                        'invisible opacity-0': covered,
                    })}
                >
                    <div
                        className={cn(
                            // Phones: a titled modal is a bottom sheet, so the container pins it to the bottom edge.
                            'flex min-h-full items-center justify-center p-0 text-center md:p-4',
                            { 'max-md:items-end': !!title },
                            dialogPanelClassName,
                        )}
                        ref={ref}
                        tabIndex={-1}
                    >
                        {enableBackdrop ? (
                            <Transition.Child
                                as="div"
                                className="bg-main/25 fixed inset-0"
                                enter="ease-out duration-300"
                                enterFrom="opacity-0"
                                enterTo="opacity-100"
                                leave="ease-in duration-200"
                                leaveFrom="opacity-100"
                                leaveTo="opacity-0"
                                onClick={(ev) => {
                                    ev.preventDefault();
                                    ev.stopPropagation();
                                    if (disableBackdropClose) return;
                                    onClose?.();
                                }}
                            />
                        ) : null}
                        <Transition.Child
                            as="div"
                            className="contents"
                            enter="ease-out duration-300"
                            enterFrom="opacity-0"
                            enterTo="opacity-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100"
                            leaveTo="opacity-0"
                        >
                            {title ? (
                                <div
                                    className={cn(
                                        'bg-bgModal relative z-10 flex flex-col rounded-md md:rounded-xl',
                                        // Bottom sheet below md (#11852 section 6): full width, rounded top,
                                        // at most 90% of the screen with the body scrolling under the title.
                                        'max-md:max-h-[90dvh] max-md:w-full max-md:rounded-b-none max-md:rounded-t-2xl',
                                        {
                                            'w-[520px]': size === 'lg',
                                            'w-[485px]': size === 'md',
                                            'w-[400px]': size === 'sm',
                                            'w-[355px]': size === 'xs',
                                        },
                                        className,
                                    )}
                                    onClick={stopPropagation}
                                >
                                    <span
                                        aria-hidden
                                        className="bg-secondaryLine mx-auto mt-2 h-1 w-10 shrink-0 rounded-full md:hidden"
                                    />
                                    <ModalTitle
                                        title={title}
                                        actions={titleActions}
                                        enableClose={enableClose}
                                        enableBack={enableBack}
                                        onClose={onClose}
                                        onBack={onBack}
                                        className={titleClassName}
                                    />
                                    <ModalBody
                                        className={cn(
                                            'max-md:min-h-0 max-md:flex-1 max-md:overflow-y-auto max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]',
                                            panelClassName,
                                        )}
                                    >
                                        {children}
                                    </ModalBody>
                                </div>
                            ) : (
                                children
                            )}
                        </Transition.Child>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
});
