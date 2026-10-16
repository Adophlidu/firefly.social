'use client';

import { ArrowLeftIcon } from '@dimensiondev/icons/ArrowLeftIcon';
import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { IconButton } from '@dimensiondev/ui/IconButton';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- IconButton wraps its children in a Tooltip, so the trigger
// has to originate in a client component rather than directly in the (server) buttons page.
export const IconButtonDemo = memo(function IconButtonDemo({ variant }: { variant: 'close' | 'back' | 'disabled' }) {
    if (variant === 'back') {
        return (
            <IconButton tooltip="Back" aria-label="Back">
                <ArrowLeftIcon className="size-6 text-main" />
            </IconButton>
        );
    }
    return (
        <IconButton tooltip="Close" aria-label="Close" disabled={variant === 'disabled'}>
            <CloseIcon className="size-6 text-main" />
        </IconButton>
    );
});
