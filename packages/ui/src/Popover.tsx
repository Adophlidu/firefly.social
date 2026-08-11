'use client';

import { classNames } from '@dimensiondev/utils/classNames';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, type ReactNode, useEffect, useState } from 'react';

function stopEvent(event: TouchEvent) {
    event.stopPropagation();
    event.preventDefault();
}

function useDisableScrollPassive() {
    const [ref, setRef] = useState<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!ref) return;
        ref.addEventListener('touchmove', stopEvent, { passive: false });

        return () => {
            ref.removeEventListener('touchmove', stopEvent);
        };
    }, [ref]);

    return { setRef };
}

export interface PopoverProps {
    open: boolean;
    children?: ReactNode;
    onClose?: () => void;
    enableBackdrop?: boolean;
    enableOverflow?: boolean;
    dialogPanelClassName?: string;
    hiddenTopLine?: boolean;
}

export function Popover({
    open,
    children,
    onClose,
    enableBackdrop = true,
    enableOverflow = true,
    dialogPanelClassName,
    hiddenTopLine = false,
}: PopoverProps) {
    const { setRef } = useDisableScrollPassive();

    return (
        <Transition appear show={open} as={Fragment}>
            <Dialog as="div" onClose={() => onClose?.()}>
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
                            className="bg-main/25 bg-opacity-30 fixed inset-0 z-40"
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
                        className={classNames(
                            'border-line bg-primaryBottom fixed inset-x-6 top-auto bottom-3 z-40 mx-auto flex max-w-[800px] flex-col justify-center rounded-2xl border p-3 shadow-[0px_4px_30px_0px_rgba(0,0,0,0.04)] dark:shadow-[0px_8px_20px_0px_rgba(255,255,255,0.04)]',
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
                            className="no-scrollbar flex max-h-[50vh] w-full shrink-0 flex-col overflow-y-auto"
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
