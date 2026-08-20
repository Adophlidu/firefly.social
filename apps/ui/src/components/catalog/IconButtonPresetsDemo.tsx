'use client';

import { BackButton } from '@dimensiondev/ui/BackButton';
import { ClearButton } from '@dimensiondev/ui/ClearButton';
import { CloseButton } from '@dimensiondev/ui/CloseButton';
import { DraftButton } from '@dimensiondev/ui/DraftButton';
import { UndoButton } from '@dimensiondev/ui/UndoButton';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- each preset wraps IconButton (Tooltip), so the trigger
// has to originate in a client component rather than directly in the (server) buttons page.
export const IconButtonPresetsDemo = memo(function IconButtonPresetsDemo({
    variant,
}: {
    variant: 'close' | 'back' | 'clear' | 'draft' | 'undo';
}) {
    switch (variant) {
        case 'back':
            return <BackButton />;
        case 'clear':
            return <ClearButton />;
        case 'draft':
            return <DraftButton />;
        case 'undo':
            return <UndoButton />;
        default:
            return <CloseButton />;
    }
});
