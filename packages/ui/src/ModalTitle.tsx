'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { ModalEscapeContext } from '@dimensiondev/ui/ModalEscapeContext';
import { cn } from '@dimensiondev/utils/cn';
import { DialogTitle } from '@headlessui/react';
import { useLingui } from '@lingui/react/macro';
import { memo, type ReactNode, use, useLayoutEffect } from 'react';

export interface ModalTitleProps {
    className?: string;
    /** The heading; `children` works too, for composing it from parts. */
    title?: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
    /** Lets `actions` grow past the 32px slot, for more than one button. */
    wideActions?: boolean;
    enableClose?: boolean;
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
            {enableClose ? (
                <IconButton
                    icon={CloseIcon}
                    label={t`Close`}
                    size="lg"
                    disabled={buttonDisabled}
                    onClick={() => onClose?.()}
                    className="text-main"
                />
            ) : enableBack ? (
                <IconButton
                    icon={ArrowLeftIcon}
                    label={t`Back`}
                    size="lg"
                    disabled={buttonDisabled}
                    onClick={() => onBack?.()}
                    className="text-main"
                />
            ) : null}
            <div className="text-main h-6 min-w-0 shrink grow basis-0 text-center text-lg font-bold leading-snug">
                {title ?? children}
            </div>
            {actions || enableClose || enableBack ? (
                <div className={cn('flex shrink-0 items-center justify-end', wideActions ? 'h-8 gap-2' : 'size-8')}>
                    {actions}
                </div>
            ) : null}
        </DialogTitle>
    );
});
