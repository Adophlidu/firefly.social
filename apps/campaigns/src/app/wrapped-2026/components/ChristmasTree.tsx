import { cn } from '@dimensiondev/utils/cn';
import { memo } from 'react';

const ORNAMENTS = [
    { cx: 66, cy: 62, fill: '#FFE23D' },
    { cx: 98, cy: 92, fill: '#FFFFFF' },
    { cx: 58, cy: 104, fill: '#FF6A1A' },
    { cx: 112, cy: 140, fill: '#FFE23D' },
    { cx: 80, cy: 132, fill: '#FF3D9A' },
    { cx: 40, cy: 146, fill: '#FFFFFF' },
] as const;

interface Props {
    className?: string;
}

/** Cover decoration: a tree in the hat's ink-outlined style; the ornaments twinkle like the light string. */
export const ChristmasTree = memo(function ChristmasTree({ className }: Props) {
    return (
        <svg className={cn(className)} viewBox="0 0 160 200" aria-hidden>
            <rect x="68" y="160" width="24" height="30" rx="4" fill="#8A4B2A" stroke="#120A2A" strokeWidth="5" />
            <g fill="#16E08A" stroke="#120A2A" strokeWidth="5" strokeLinejoin="round">
                <path d="M80 86 L146 164 Q80 176 14 164 Z" />
                <path d="M80 50 L130 118 Q80 128 30 118 Z" />
                <path d="M80 18 L114 74 Q80 82 46 74 Z" />
            </g>
            <g fill="none" stroke="#FF3D9A" strokeWidth="5" strokeLinecap="round">
                <path d="M56 70 Q82 84 104 62" />
                <path d="M42 112 Q84 130 120 102" />
                <path d="M28 158 Q84 178 136 146" />
            </g>
            {ORNAMENTS.map((ornament) => (
                <circle
                    key={`${ornament.cx}-${ornament.cy}`}
                    className="tree-ornament"
                    cx={ornament.cx}
                    cy={ornament.cy}
                    r="7"
                    fill={ornament.fill}
                    stroke="#120A2A"
                    strokeWidth="3"
                />
            ))}
            <path
                d="M80 2 L85.9 13.9 L99 15.8 L89.5 25 L91.8 38 L80 31.9 L68.2 38 L70.5 25 L61 15.8 L74.1 13.9 Z"
                fill="#FFE23D"
                stroke="#120A2A"
                strokeWidth="4"
                strokeLinejoin="round"
            />
        </svg>
    );
});
