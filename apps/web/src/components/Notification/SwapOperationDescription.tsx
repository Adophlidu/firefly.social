'use client';

import { memo } from 'react';

import { SwapActivityHeader } from '#/components/Swap/SwapActivityHeader.js';
import { resolveSwapActivityPresentation } from '#/helpers/resolveSwapActivityPresentation.js';
import type { SwapActivity } from '#/providers/types/Firefly.js';

interface SwapOperationDescriptionProps {
    activity: SwapActivity;
    className?: string;
}

/**
 * The compact "Swapped $X TOKEN to Y TOKEN on DEX" operation pill shared by the
 * transaction like/quote notifications.
 */
export const SwapOperationDescription = memo(function SwapOperationDescription({
    activity,
    className,
}: SwapOperationDescriptionProps) {
    const presentation = resolveSwapActivityPresentation(activity);
    if (!presentation) return null;
    return <SwapActivityHeader activity={activity} presentation={presentation} className={className} />;
});
