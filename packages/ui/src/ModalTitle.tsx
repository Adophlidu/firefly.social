'use client';

import CloseIcon from '@dimensiondev/assets/close.svg';
import LeftArrowIcon from '@dimensiondev/assets/left-arrow.svg';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { DialogTitle } from '@headlessui/react';
import { memo, type ReactNode } from 'react';

export interface ModalTitleProps {
    className?: string;
    title: ReactNode;
    actions?: ReactNode;
    enableClose?: boolean;
    enableBack?: boolean;
    buttonDisabled?: boolean;
    closeTooltip?: ReactNode;
    backTooltip?: ReactNode;
    onBack?: () => void;
    onClose?: () => void;
}

export const ModalTitle = memo(function ModalTitle({
    className,
    title,
    actions,
    enableClose = true,
    enableBack = false,
    buttonDisabled = false,
    closeTooltip,
    backTooltip,
    onBack,
    onClose,
}: ModalTitleProps) {
    return (
        <DialogTitle
            as="div"
            className={classNames('flex w-full items-center justify-center gap-2 rounded-t-[12px] p-4', className)}
        >
            {enableClose ? (
                <IconButton
                    aria-label="Close"
                    tooltip={closeTooltip}
                    disabled={buttonDisabled}
                    onClick={() => onClose?.()}
                    className="text-main cursor-pointer"
                >
                    <CloseIcon
                        width={24}
                        height={24}
                        className={classNames('text-main', { 'cursor-pointer': !buttonDisabled })}
                    />
                </IconButton>
            ) : enableBack ? (
                <IconButton
                    aria-label="Back"
                    tooltip={backTooltip}
                    disabled={buttonDisabled}
                    onClick={() => onBack?.()}
                    className="text-main cursor-pointer"
                >
                    <LeftArrowIcon
                        width={24}
                        height={24}
                        className={classNames('text-main', { 'cursor-pointer': !buttonDisabled })}
                    />
                </IconButton>
            ) : null}
            <div className="text-main h-6 shrink grow basis-0 text-center text-lg leading-snug font-bold">{title}</div>
            <div className="flex size-8 items-center justify-end">{actions}</div>
        </DialogTitle>
    );
});
