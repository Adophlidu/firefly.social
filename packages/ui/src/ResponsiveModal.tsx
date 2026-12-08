'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { BottomSheet } from '@dimensiondev/ui/BottomSheet';
import { Modal, type ModalProps } from '@dimensiondev/ui/Modal';
import { ModalTitle } from '@dimensiondev/ui/ModalTitle';
import { cn } from '@dimensiondev/utils/cn';
import { memo, type ReactNode } from 'react';

export interface ResponsiveModalProps {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    children?: ReactNode;
    size?: ModalProps['size'];
    /**
     * Desktop title-bar close. Ignored on the sheet: the drag handle and backdrop
     * dismiss instead. Defaults to `true`.
     */
    enableClose?: boolean;
    enableBack?: boolean;
    onBack?: () => void;
    titleActions?: ReactNode;
    disableDialogClose?: boolean;
    disableBackdropClose?: boolean;
    enableBackdrop?: boolean;
    /** Desktop `ModalPanel` class. */
    className?: string;
    /** Desktop `ModalBody` class. */
    panelClassName?: string;
    /** Desktop `ModalTitle` class. */
    titleClassName?: string;
    dialogClassName?: string;
    dialogPanelClassName?: string;
    /** Forwarded to `BottomSheet`. */
    enableOverflow?: boolean;
    /** `BottomSheet` panel class (`dialogPanelClassName`). */
    sheetClassName?: string;
    /** Sheet `ModalTitle` class. */
    sheetTitleClassName?: string;
    /** Class on the sheet body wrapper around `children`. */
    sheetBodyClassName?: string;
    /** Class on the flex column that wraps sheet title + body (height / overflow). */
    sheetContentClassName?: string;
}

/**
 * Titled dialog that is a centered `Modal` from `md` up and a `BottomSheet` below.
 * The sheet never shows a close control (handle + backdrop dismiss); `enableBack` still
 * works on both breakpoints for multi-step flows.
 */
export const ResponsiveModal = memo(function ResponsiveModal({
    open,
    onClose,
    title,
    children,
    size,
    enableClose = true,
    enableBack = false,
    onBack,
    titleActions,
    disableDialogClose = false,
    disableBackdropClose,
    enableBackdrop,
    className,
    panelClassName,
    titleClassName,
    dialogClassName,
    dialogPanelClassName,
    enableOverflow,
    sheetClassName,
    sheetTitleClassName,
    sheetBodyClassName,
    sheetContentClassName,
}: ResponsiveModalProps) {
    const isMedium = useIsMedium();

    if (isMedium) {
        return (
            <Modal
                open={open}
                onClose={onClose}
                title={title}
                size={size}
                enableClose={enableClose}
                enableBack={enableBack}
                onBack={onBack}
                titleActions={titleActions}
                disableDialogClose={disableDialogClose}
                disableBackdropClose={disableBackdropClose}
                enableBackdrop={enableBackdrop}
                className={className}
                panelClassName={panelClassName}
                titleClassName={titleClassName}
                dialogClassName={dialogClassName}
                dialogPanelClassName={dialogPanelClassName}
            >
                {children}
            </Modal>
        );
    }

    return (
        <BottomSheet
            open={open}
            onClose={onClose}
            enableBackdrop={enableBackdrop}
            enableOverflow={enableOverflow}
            // BottomSheet's inner pt-3 already clears the handle and ModalTitle brings its own p-4,
            // so the panel's top padding would only stack a third gap above the title.
            dialogPanelClassName={cn('pt-0', sheetClassName)}
        >
            <div className={cn('flex min-h-0 flex-col', sheetContentClassName)}>
                <ModalTitle
                    title={title}
                    enableClose={false}
                    enableBack={enableBack}
                    onBack={onBack}
                    onClose={onClose}
                    actions={titleActions}
                    className={sheetTitleClassName}
                />
                <div className={cn('min-h-0', sheetBodyClassName)}>{children}</div>
            </div>
        </BottomSheet>
    );
});
