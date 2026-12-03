'use client';

'use client';

import { cn } from '@dimensiondev/utils/cn';
import { type HTMLAttributes, memo, type MouseEvent } from 'react';

export type ModalPanelSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ModalPanelProps extends HTMLAttributes<HTMLDivElement> {
    size?: ModalPanelSize;
}

const SIZE_CLASS_NAME: Record<ModalPanelSize, string> = {
    lg: 'w-[520px]',
    md: 'w-[485px]',
    sm: 'w-[400px]',
    xs: 'w-[355px]',
};

function stopPropagation(event: MouseEvent) {
    event.stopPropagation();
}

/**
 * The surface of a modal: background, radius and width, and a bottom sheet below md (full width,
 * rounded top, at most 90% of the screen). Compose it inside a `Modal` that has no `title`:
 * `ModalPanel` > `ModalHeader` + `ModalBody` + `ModalFooter`. Clicks stop here so they never reach
 * the backdrop.
 */
export const ModalPanel = memo<ModalPanelProps>(function ModalPanel({ size, className, onClick, ...rest }) {
    return (
        <div
            data-slot="modal-panel"
            {...rest}
            className={cn(
                'bg-bgModal relative z-10 flex flex-col rounded-md md:rounded-xl',
                // Bottom sheet below md (#11852 section 6): full width, rounded top,
                // at most 90% of the screen with the body scrolling under the title.
                'max-md:max-h-[90dvh] max-md:w-full max-md:rounded-b-none max-md:rounded-t-2xl',
                size ? SIZE_CLASS_NAME[size] : undefined,
                className,
            )}
            onClick={onClick ?? stopPropagation}
        />
    );
});
