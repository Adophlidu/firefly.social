'use client';

import { getPackStageLabel, type PackStageLabel } from '@dimensiondev/renaiss/getPackStageLabel';
import type { CardPackStage } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans } from '@lingui/react/macro';
import { memo, type ReactNode } from 'react';

interface PackStageTagProps {
    stage: CardPackStage | (string & {});
    className?: string;
}

const STAGE_STYLES: Record<Exclude<PackStageLabel, 'archived'>, { className: string; label: ReactNode }> = {
    // Figma cards-Light: the stage color on a 16% tint of it with a ring; Cards-Dark darkens the ring.
    live: {
        className: 'bg-[#0CBB75]/[.16] text-[#0CBB75] ring-1 ring-inset ring-[#86ECC2] dark:ring-[#005437]',
        label: <Trans>Live</Trans>,
    },
    'sold-out': {
        className:
            'bg-[#EC4E9D]/[.16] text-[#DB4891] ring-1 ring-inset ring-[#DB4891] dark:text-[#FF5E86] dark:ring-[#6B1A2E]',
        label: <Trans>Sold Out</Trans>,
    },
    upcoming: { className: 'bg-bg text-second', label: <Trans>Upcoming</Trans> },
};

/** `● Live` / `● Sold Out` / `● Upcoming`; archived packs render nothing. */
export const PackStageTag = memo(function PackStageTag({ stage, className }: PackStageTagProps) {
    const label = getPackStageLabel(stage);
    if (label === 'archived') return null;
    const style = STAGE_STYLES[label];

    return (
        <span
            className={cn(
                'inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium leading-4',
                style.className,
                className,
            )}
        >
            <span className="size-2 shrink-0 rounded-full bg-current" aria-hidden />
            {style.label}
        </span>
    );
});
