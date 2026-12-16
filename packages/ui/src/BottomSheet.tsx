'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { cn } from '@dimensiondev/utils/cn';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, type ReactNode } from 'react';

export interface BottomSheetProps {
    open: boolean;
    children?: ReactNode;
    onClose?: () => void;
    enableBackdrop?: boolean;
    enableOverflow?: boolean;
    dialogPanelClassName?: string;
    hiddenTopLine?: boolean;
    /**
     * The body takes the whole height the panel was given, so a `flex-1` list inside it gets that
     * height and scrolls. Without it the body is as tall as its content and such a list is 0px tall.
     */
    fillHeight?: boolean;
    /**
     * When false, skip Headless Dialog inert, body scroll-lock and focus trap.
     * Menu sheets use this so opening the sheet does not freeze or shift the page
     * underneath; backdrop click and Escape still dismiss via Dialog.
     */
    modal?: boolean;
}

export function BottomSheet({
    open,
    children,
    onClose,
    enableBackdrop = true,
    enableOverflow = true,
    dialogPanelClassName,
    hiddenTopLine = false,
    fillHeight = false,
    modal = true,
}: BottomSheetProps) {
    const { setRef } = useDisableScrollPassive();

    return (
        <Transition appear show={open} as={Fragment}>
            {/* __demoMode is Headless's switch for non-modal Dialog chrome. */}
            <Dialog as="div" onClose={() => onClose?.()} __demoMode={!modal}>
                {enableBackdrop ? (
                    <Transition.Child
                        as={Fragment}
                        enter="ease-out duration-300"
                        enterFrom="opacity-0"
                        enterTo="opacity-100"
                        leave="ease-in duration-200"
                        leaveFrom="opacity-100"
                        leaveTo="opacity-0"
                    >
                        <div
                            className="bg-main/25 fixed inset-0 z-40 bg-opacity-30"
                            ref={(node) => {
                                setRef(node);
                            }}
                        />
                    </Transition.Child>
                ) : null}
                <Transition.Child
                    as={Fragment}
                    enter="transition-transform ease-out duration-300"
                    enterFrom="translate-y-full"
                    enterTo="translate-y-0"
                    leave="transition-transform ease-in duration-200"
                    leaveFrom="translate-y-0"
                    leaveTo="translate-y-full"
                >
                    <Dialog.Panel
                        className={cn(
                            'border-line bg-bgModal fixed inset-x-6 bottom-3 top-auto z-40 mx-auto flex max-w-[800px] flex-col justify-center rounded-2xl border p-3 shadow-[0px_4px_30px_0px_rgba(0,0,0,0.04)] dark:shadow-[0px_8px_20px_0px_rgba(255,255,255,0.04)]',
                            dialogPanelClassName,
                        )}
                        style={{ overflow: !enableOverflow ? 'unset' : 'hidden' }}
                    >
                        {!hiddenTopLine ? (
                            <div className="absolute inset-x-0 top-0.5 z-10 m-auto flex w-20 cursor-pointer justify-center p-2">
                                <div className="bg-main h-1 w-12 rounded-full" />
                            </div>
                        ) : null}
                        <div
                            className={cn(
                                'no-scrollbar flex max-h-[50vh] w-full flex-col overflow-y-auto pt-3',
                                fillHeight ? 'min-h-0 flex-1' : 'shrink-0',
                            )}
                            style={{
                                overflow: !enableOverflow ? 'unset' : undefined,
                                maxHeight: !enableOverflow ? 'unset' : undefined,
                            }}
                        >
                            {children}
                        </div>
                    </Dialog.Panel>
                </Transition.Child>
            </Dialog>
        </Transition>
    );
}
