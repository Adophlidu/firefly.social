'use client';

import { useDisableScrollPassive } from '@dimensiondev/hooks/useDisableScrollPassive';
import { cn } from '@dimensiondev/utils/cn';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment, type PointerEvent, type ReactNode, useRef } from 'react';

/** Dragged this far down, or flicked down this fast (px/ms), the sheet closes; otherwise it springs back. */
const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.5;
const LEAVE_DURATION = 200;

/**
 * Closes by dragging its handle down. Mark a header inside `children` with `data-sheet-drag-handle`
 * and `touch-none` to let it drag the sheet too; controls in it keep their own taps.
 */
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
    const dragRef = useRef<{ pointerId: number; startY: number; startTime: number } | null>(null);

    // The offset is the `translate` property, which adds to the `transform` the open/close transition
    // animates: a dismissed sheet keeps sliding from where the finger left it.
    function handlePointerDown(event: PointerEvent<HTMLElement>) {
        const target = event.target as HTMLElement;
        if (!event.isPrimary || event.button !== 0) return;
        if (!target.closest('[data-sheet-drag-handle]') || target.closest('button, a, input')) return;
        dragRef.current = { pointerId: event.pointerId, startY: event.clientY, startTime: event.timeStamp };
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function handlePointerMove(event: PointerEvent<HTMLElement>) {
        if (dragRef.current?.pointerId !== event.pointerId) return;
        event.currentTarget.style.translate = `0 ${Math.max(0, event.clientY - dragRef.current.startY)}px`;
    }

    function handlePointerEnd(event: PointerEvent<HTMLElement>) {
        const drag = dragRef.current;
        if (drag?.pointerId !== event.pointerId) return;
        dragRef.current = null;
        const panel = event.currentTarget;
        const springBack = () => {
            panel.style.translate = '';
            panel.animate?.([{ translate: `0 ${distance}px` }, { translate: '0 0' }], {
                duration: 200,
                easing: 'ease-out',
            });
        };
        const distance = Math.max(0, event.clientY - drag.startY);
        const velocity = distance / Math.max(1, event.timeStamp - drag.startTime);
        const dismissed =
            event.type === 'pointerup' &&
            (distance > DISMISS_DISTANCE || (distance > 24 && velocity > DISMISS_VELOCITY));
        if (!dismissed) {
            springBack();
            return;
        }
        onClose?.();
        // A caller may refuse to close; the sheet then returns instead of staying half off screen.
        window.setTimeout(() => {
            if (panel.isConnected) springBack();
        }, LEAVE_DURATION * 2);
    }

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
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerEnd}
                        onPointerCancel={handlePointerEnd}
                    >
                        {!hiddenTopLine ? (
                            <div
                                data-sheet-drag-handle
                                className="absolute inset-x-0 top-0 z-10 m-auto flex h-7 w-40 cursor-grab touch-none justify-center pt-2.5"
                            >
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
