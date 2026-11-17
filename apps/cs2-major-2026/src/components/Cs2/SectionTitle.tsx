import { cn } from '@dimensiondev/utils/cn';
import type { ReactNode } from 'react';

interface SectionTitleProps {
    children: ReactNode;
    /** Glowing marker and a larger heading, as on the bracket and leaderboard. */
    glow?: boolean;
    className?: string;
}

/** Red square marker + uppercase Oswald heading used by every section. */
export function SectionTitle({ children, glow, className }: SectionTitleProps) {
    return (
        <h2 className={cn('flex items-center gap-3', className)}>
            <span
                aria-hidden
                className={cn('bg-cs2-red size-3 shrink-0', glow ? 'shadow-[0_0_12px_0_#ff1f2d] sm:size-3.5' : null)}
            />
            <span
                className={cn(
                    'font-display text-xl font-medium tracking-[0.1em] text-white uppercase sm:text-2xl',
                    glow ? 'sm:text-3xl' : null,
                )}
            >
                {children}
            </span>
        </h2>
    );
}
