'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import type { IconProps } from '@dimensiondev/icons/createIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { ModalEscapeContext } from '@dimensiondev/ui/ModalEscapeContext';
import { cn } from '@dimensiondev/utils/cn';
import { DialogTitle } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, use, useLayoutEffect } from 'react';

/** Hidden while inside a ModalPanel below md, i.e. while the modal is a bottom sheet. */
const SHEET_HIDDEN = 'max-md:[[data-slot=modal-panel]_&]:hidden';

const LEADING_GLYPH_CLASS_NAME =
    'absolute inset-0 size-full transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-none';

/**
 * Close and back drawn in one box, so the button turns from one into the other when a modal
 * moves between its first step and a later one. The button's `data-leading` picks the glyph.
 */
function LeadingIcon({ className, ...props }: IconProps) {
    return (
        <span className={cn('relative block', className)}>
            <CloseIcon
                {...props}
                className={cn(
                    LEADING_GLYPH_CLASS_NAME,
                    'group-data-[leading=back]/leading:-rotate-90 group-data-[leading=back]/leading:scale-75 group-data-[leading=back]/leading:opacity-0',
                )}
            />
            <ArrowLeftIcon
                {...props}
                className={cn(
                    LEADING_GLYPH_CLASS_NAME,
                    'rotate-90 scale-75 opacity-0 group-data-[leading=back]/leading:rotate-0 group-data-[leading=back]/leading:scale-100 group-data-[leading=back]/leading:opacity-100',
                )}
            />
        </span>
    );
}

LeadingIcon.displayName = 'LeadingIcon';

export interface ModalTitleProps {
    className?: string;
    /** The heading; `children` works too, for composing it from parts. */
    title?: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
    /** Lets `actions` grow past the 32px slot, for more than one button. */
    wideActions?: boolean;
    /**
     * Inside a `ModalPanel`, close hides below md: the bottom sheet closes from its backdrop instead.
     * `'escape'` shows no close button at all, for a dialog whose own buttons close it; Escape still does.
     */
    enableClose?: boolean | 'escape';
    /** Keep close on the bottom sheet too, for a modal whose backdrop does not close it. */
    sheetClose?: boolean;
    enableBack?: boolean;
    buttonDisabled?: boolean;
    onBack?: () => void;
    onClose?: () => void;
}

export const ModalTitle = memo(function ModalTitle({
    className,
    title,
    children,
    actions,
    wideActions = false,
    enableClose = true,
    enableBack = false,
    sheetClose = false,
    buttonDisabled = false,
    onBack,
    onClose,
}: ModalTitleProps) {
    const { t } = useLingui();
    const showClose = enableClose === true;
    const hasLeading = showClose || enableBack;
    // Close (not back) gives way to the backdrop while a ModalPanel is a bottom sheet (below md).
    const leadingHiddenOnSheet = showClose && !sheetClose;

    // Escape in the enclosing Modal does what the visible button does.
    const escapeActionRef = use(ModalEscapeContext);
    const escapeAction = buttonDisabled ? undefined : enableClose ? onClose : enableBack ? onBack : undefined;
    useLayoutEffect(() => {
        if (!escapeActionRef || !escapeAction) return;
        escapeActionRef.current = escapeAction;
        return () => {
            if (escapeActionRef.current === escapeAction) escapeActionRef.current = null;
        };
    }, [escapeActionRef, escapeAction]);

    return (
        <DialogTitle
            as="div"
            data-slot="modal-title"
            className={cn('flex w-full items-center justify-center gap-2 rounded-t-xl p-4', className)}
        >
            {/* One button for both roles: swapping two buttons would drop keyboard focus on every step. */}
            {hasLeading ? (
                <IconButton
                    icon={LeadingIcon}
                    label={showClose ? t`Close` : t`Back`}
                    size="lg"
                    disabled={buttonDisabled}
                    data-leading={showClose ? 'close' : 'back'}
                    onClick={() => (showClose ? onClose?.() : onBack?.())}
                    className={cn('group/leading text-main', { [SHEET_HIDDEN]: leadingHiddenOnSheet })}
                />
            ) : null}
            <div className="text-main h-6 min-w-0 shrink grow basis-0 text-center text-lg font-bold leading-snug">
                {title ?? children}
            </div>
            {actions || hasLeading ? (
                <div
                    className={cn('flex shrink-0 items-center justify-end', wideActions ? 'h-8 gap-2' : 'size-8', {
                        [SHEET_HIDDEN]: leadingHiddenOnSheet && !actions,
                    })}
                >
                    {actions}
                </div>
            ) : null}
        </DialogTitle>
    );
});
