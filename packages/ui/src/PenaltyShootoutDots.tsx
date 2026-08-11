import { classNames } from '@dimensiondev/utils/classNames';
import { memo } from 'react';

export type PenaltyKickOutcome = 0 | 1 | 2;

export type PenaltyDotVariant = 'scored' | 'missed' | 'pending';

export interface PenaltyDotDescriptor {
    /** Stable per-kick index, used as the React key. */
    key: number;
    variant: PenaltyDotVariant;
}

export function getPenaltyDotVariant(outcome: PenaltyKickOutcome): PenaltyDotVariant {
    switch (outcome) {
        case 1:
            return 'scored';
        case 2:
            return 'missed';
        default:
            return 'pending';
    }
}

/** Build per-kick dot descriptors for one shootout side; null when there are no kicks. */
export function buildPenaltyDots(outcomes: PenaltyKickOutcome[] | undefined | null): PenaltyDotDescriptor[] | null {
    if (!outcomes?.length) return null;
    return outcomes.map((outcome, index) => ({ key: index, variant: getPenaltyDotVariant(outcome) }));
}

const DOT_VARIANT_CLASS: Record<PenaltyDotVariant, string> = {
    scored: 'bg-[#48ad3c]',
    missed: 'bg-danger',
    pending: 'bg-[#d1d1d1]',
};

interface PenaltyShootoutDotsProps {
    outcomes?: PenaltyKickOutcome[];
    className?: string;
}

/**
 * Renders one side of a penalty shootout as a row of 4px dots (4px gap):
 * green = scored, red = missed, gray = pending. Renders the full kick array
 * (growing beyond five) and renders nothing when there are no kicks yet.
 */
export const PenaltyShootoutDots = memo(function PenaltyShootoutDots({
    outcomes,
    className,
}: PenaltyShootoutDotsProps) {
    const dots = buildPenaltyDots(outcomes);
    if (!dots) return null;

    return (
        <div className={classNames('flex items-center gap-1', className)} aria-hidden>
            {dots.map((dot) => (
                <span key={dot.key} className={classNames('size-1 rounded-[2px]', DOT_VARIANT_CLASS[dot.variant])} />
            ))}
        </div>
    );
});
