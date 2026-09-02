'use client';

import { TextOverflowTooltip } from '@dimensiondev/ui/TextOverflowTooltip';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- passing a Server Component's JSX across the boundary as
// TextOverflowTooltip's children breaks that clone, so the trigger has to originate in a
// client component rather than directly in the (server) overlays page.
export const TextOverflowTooltipDemo = memo(function TextOverflowTooltipDemo() {
    return (
        <div className="flex flex-col gap-4">
            <div className="w-40">
                <p className="mb-1 text-xs text-second">Overflowing (tooltip)</p>
                <TextOverflowTooltip content="A very long label that cannot fit in the truncated row" appendTo="parent">
                    <p className="truncate text-sm">A very long label that cannot fit in the truncated row</p>
                </TextOverflowTooltip>
            </div>
            <div className="w-40">
                <p className="mb-1 text-xs text-second">Fits (no tooltip)</p>
                <TextOverflowTooltip content="Short" appendTo="parent">
                    <p className="truncate text-sm">Short</p>
                </TextOverflowTooltip>
            </div>
        </div>
    );
});
