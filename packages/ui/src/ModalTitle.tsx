'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { classNames } from '@dimensiondev/utils/classNames';
import { DialogTitle } from '@headlessui/react';
import { Trans, useLingui } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

export interface ModalTitleProps {
    className?: string;
    title: ReactNode;
    actions?: ReactNode;
    enableClose?: boolean;
    enableBack?: boolean;
    buttonDisabled?: boolean;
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
    onBack,
    onClose,
}: ModalTitleProps) {
    const { t } = useLingui();

    return (
        <DialogTitle
            as="div"
            className={classNames('flex w-full items-center justify-center gap-2 rounded-t-[12px] p-4', className)}
        >
            {enableClose ? (
                <IconButton
                    aria-label={t`Close`}
                    tooltip={<Trans>Close</Trans>}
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
                    aria-label={t`Back`}
                    tooltip={<Trans>Back</Trans>}
                    disabled={buttonDisabled}
                    onClick={() => onBack?.()}
                    className="text-main cursor-pointer"
                >
                    <ArrowLeftIcon
                        width={24}
                        height={24}
                        className={classNames('text-main', { 'cursor-pointer': !buttonDisabled })}
                    />
                </IconButton>
            ) : null}
            <div className="text-main h-6 shrink grow basis-0 text-center text-lg font-bold leading-snug">{title}</div>
            <div className="flex size-8 items-center justify-end">{actions}</div>
        </DialogTitle>
    );
});
