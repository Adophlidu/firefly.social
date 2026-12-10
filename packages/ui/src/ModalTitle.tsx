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
    /** `'mobile'` shows close only while the modal is a bottom sheet (below md); Escape still closes it. */
    enableClose?: boolean | 'mobile';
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
    buttonDisabled = false,
    onBack,
    onClose,
}: ModalTitleProps) {
    const { t } = useLingui();
    const mobileOnly = enableClose === 'mobile';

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
            {enableClose || enableBack ? (
                <IconButton
                    icon={LeadingIcon}
                    label={enableClose ? t`Close` : t`Back`}
                    size="lg"
                    disabled={buttonDisabled}
                    data-leading={enableClose ? 'close' : 'back'}
                    onClick={() => (enableClose ? onClose?.() : onBack?.())}
                    className={cn('group/leading text-main', mobileOnly && 'md:hidden')}
                />
            ) : null}
            <div className="text-main h-6 min-w-0 shrink grow basis-0 text-center text-lg font-bold leading-snug">
                {title ?? children}
            </div>
            {actions || enableClose || enableBack ? (
                <div
                    className={cn(
                        'flex shrink-0 items-center justify-end',
                        wideActions ? 'h-8 gap-2' : 'size-8',
                        mobileOnly && !actions && 'md:hidden',
                    )}
                >
                    {actions}
                </div>
            ) : null}
        </DialogTitle>
    );
});
