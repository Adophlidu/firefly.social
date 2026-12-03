import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

/**
 * The action row at the bottom of a `ModalPanel`, after `ModalBody`. Buttons stack full width on
 * phones, with the primary one first, and sit at the right end from md up. The row is padded for
 * the home indicator when the panel is a bottom sheet.
 */
export const ModalFooter = memo<HTMLAttributes<HTMLDivElement>>(function ModalFooter({ className, ...rest }) {
    return (
        <div
            data-slot="modal-footer"
            {...rest}
            className={cn(
                'flex shrink-0 flex-col gap-2 px-6 pb-6 pt-0 md:flex-row md:items-center md:justify-end',
                'max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom))]',
                className,
            )}
        />
    );
});
