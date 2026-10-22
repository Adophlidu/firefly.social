'use client';

import { CloseIcon } from '@dimensiondev/icons/CloseIcon';
import { MoreIcon } from '@dimensiondev/icons/MoreIcon';
import { PlayIcon } from '@dimensiondev/icons/PlayIcon';
import { IconButton, type IconButtonSize } from '@dimensiondev/ui/IconButton';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- IconButton wraps its button in a Tooltip, so the trigger
// has to originate in a client component rather than directly in the (server) buttons page.
export const IconButtonDemo = memo(function IconButtonDemo({
    variant,
    size = 'md',
}: {
    variant: 'square' | 'circle' | 'disabled' | 'loading';
    size?: IconButtonSize;
}) {
    switch (variant) {
        case 'circle':
            return <IconButton icon={PlayIcon} label="Play" shape="circle" size={size} className="text-main" />;
        case 'disabled':
            return <IconButton icon={CloseIcon} label="Close" size={size} className="text-main" disabled />;
        case 'loading':
            return <IconButton icon={MoreIcon} label="More" size={size} className="text-main" loading />;
        default:
            return <IconButton icon={MoreIcon} label="More" size={size} className="text-main" />;
    }
});
