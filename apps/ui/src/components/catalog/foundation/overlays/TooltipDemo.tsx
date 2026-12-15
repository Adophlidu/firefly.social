'use client';

import { Tooltip } from '@dimensiondev/ui/Tooltip';
import { memo } from 'react';

// Tippy's internal implementation clones `children` to attach a ref, which requires a
// real client-side element -- passing a Server Component's JSX across the boundary as
// Tooltip's children breaks that clone, so the trigger has to originate in a client
// component rather than directly in the (server) overlays page.
export const TooltipDemo = memo(function TooltipDemo({ alwaysVisible = false }: { alwaysVisible?: boolean }) {
    return (
        <Tooltip
            content={<span className="whitespace-nowrap">Helpful hint</span>}
            visible
            appendTo="parent"
            alwaysVisible={alwaysVisible}
            className={
                alwaysVisible
                    ? '!rounded-md !bg-main !text-xs !text-primaryBottom [&_.tippy-content]:px-3 [&_.tippy-content]:py-1.5'
                    : undefined
            }
        >
            <span className="cursor-default rounded-lg border border-secondaryLine px-2.5 py-1 text-xs leading-6 tracking-wide">
                Hover me
            </span>
        </Tooltip>
    );
});

const LONG_TOOLTIP_SAMPLE = Array.from({ length: 24 }, (_, index) => `domain-${index + 1}.eth`).join(', ');

export const CollapsibleTooltipDemo = memo(function CollapsibleTooltipDemo() {
    return (
        <Tooltip content={LONG_TOOLTIP_SAMPLE} placement="bottom" maxLines={4} appendTo="parent">
            <span className="cursor-default rounded-lg border border-secondaryLine px-2.5 py-1 text-xs leading-6 tracking-wide">
                Hover for long list
            </span>
        </Tooltip>
    );
});
