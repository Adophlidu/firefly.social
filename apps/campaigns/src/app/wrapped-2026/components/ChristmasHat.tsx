import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

interface Props {
    className?: string;
}

export const ChristmasHat = memo(function ChristmasHat({ className }: Props) {
    return (
        <svg className={cn(className)} viewBox="0 0 160 120" aria-hidden>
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
