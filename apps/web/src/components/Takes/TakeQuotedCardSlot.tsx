'use client';

import { useIsMedium } from '@dimensiondev/hooks/useMediaQuery';
import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

import { TakeQuotedCard } from '#/components/Takes/TakeQuotedCard.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';

interface TakeQuotedCardSlotProps {
    context: Ltp1Context;
    /** See `TakeQuotedCard`. */
    showTargetCard?: boolean;
    /**
     * Indent the card like the post body above it (`PostBodyContent`: 52px, dropped below 620px).
     * Off where the body already sits in its own column (`ThreadBody`).
     */
    indent?: boolean;
    className?: string;
}

/** The quoted card under a Take's text, aligned with the text at every width. */
export const TakeQuotedCardSlot = memo(function TakeQuotedCardSlot({
    context,
    showTargetCard,
    indent = true,
    className,
}: TakeQuotedCardSlotProps) {
    // The same media query the body's indent follows, so the two never disagree.
    const isMedium = useIsMedium('max');

    return (
        <div
            className={cn('empty:hidden', { 'ml-[var(--post-indent,52px)]': indent && !isMedium }, className)}
            data-testid="take-quoted-card"
        >
            <TakeQuotedCard context={context} showTargetCard={showTargetCard} />
        </div>
    );
});
