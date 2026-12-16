import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

interface AvatarChristmasHatProps {
    className?: string;
}

/**
 * A Santa hat worn on a round avatar, drawn like the one in the 2026 year review (wrapped-2026).
 * Place it inside a `relative` box the size of the avatar: it scales with that box and sits on the
 * top of the avatar, sticking out above it, so the box must not clip its overflow.
 */
export const AvatarChristmasHat = memo(function AvatarChristmasHat({ className }: AvatarChristmasHatProps) {
    return (
        <svg
            className={cn(
                'pointer-events-none absolute left-[8%] top-[-38%] z-10 w-[90%] origin-bottom rotate-[12deg] overflow-visible',
                className,
            )}
            viewBox="0 0 160 120"
            aria-hidden
        >
            <path
                d="M14 86 C18 40 60 8 104 14 C138 18 150 44 150 70 L150 86 Z"
                fill="#E8263B"
                stroke="#120A2A"
                strokeWidth="5"
                strokeLinejoin="round"
            />
            <path d="M104 14 C138 18 150 44 150 70 L128 70 C126 48 118 30 96 22 Z" fill="#C4162B" opacity=".55" />
            <rect x="4" y="80" width="152" height="32" rx="16" fill="#FFFFFF" stroke="#120A2A" strokeWidth="5" />
            <circle cx="146" cy="22" r="15" fill="#FFFFFF" stroke="#120A2A" strokeWidth="5" />
        </svg>
    );
});
