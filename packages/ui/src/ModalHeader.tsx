import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo } from 'react';

export interface ModalHeaderProps extends HTMLAttributes<HTMLDivElement> {
    /** Show the bottom-sheet drag handle above the content, below md only. */
    showHandle?: boolean;
}

/**
 * The top region of a `ModalPanel`: the bottom-sheet drag handle (below md) and a `ModalTitle`.
 * Anything else that belongs with the title, such as a subtitle or a tab bar, goes in here too.
 */
export const ModalHeader = memo<ModalHeaderProps>(function ModalHeader({
    showHandle = true,
    className,
    children,
    ...rest
}) {
    return (
        <div data-slot="modal-header" {...rest} className={cn('flex shrink-0 flex-col', className)}>
            {showHandle ? (
                <span
                    aria-hidden
                    data-slot="modal-handle"
                    className="bg-secondaryLine mx-auto mt-2 h-1 w-10 shrink-0 rounded-full md:hidden"
                />
            ) : null}
            {children}
        </div>
    );
});
