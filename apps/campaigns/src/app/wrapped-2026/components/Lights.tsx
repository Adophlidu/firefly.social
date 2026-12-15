import { cn } from '@dimensiondev/utils/cn';
import { type CSSProperties, memo } from 'react';

const BULBS = [
    { x: 24, y: 20, fill: '#FFE23D' },
    { x: 58, y: 34, fill: '#FF3D9A' },
    { x: 80, y: 26, fill: '#16E08A' },
    { x: 120, y: 14, fill: '#FFFFFF' },
    { x: 150, y: 10, fill: '#FF6A1A' },
    { x: 180, y: 14, fill: '#FFE23D' },
    { x: 214, y: 24, fill: '#FF3D9A' },
    { x: 244, y: 30, fill: '#16E08A' },
    { x: 272, y: 24, fill: '#FFFFFF' },
    { x: 312, y: 12, fill: '#FF6A1A' },
    { x: 340, y: 8, fill: '#FFE23D' },
    { x: 368, y: 10, fill: '#FF3D9A' },
] as const;

interface Props {
    className?: string;
    style?: CSSProperties;
    /** Loader mode: only the first `lit` bulbs glow. Undefined keeps them all blinking. */
    lit?: number;
}

/** Christmas light string — stretches to the phone width via preserveAspectRatio="none". */
export const Lights = memo(function Lights({ className, style, lit }: Props) {
    return (
        <div
            className={cn('lights', className, { progress: lit !== undefined, all: lit === BULBS.length })}
            style={style}
        >
            {/* Extra Y room so wire peaks / bulb bottoms are not clipped; X stays 0–390 for full bleed. */}
            <svg viewBox="0 -18 390 78" preserveAspectRatio="none" aria-hidden>
                <path
                    d="M0 8 Q48 50 97 14 Q146 -18 195 16 Q244 50 292 14 Q341 -18 390 10"
                    fill="none"
                    stroke="#120A2A"
                    strokeWidth="3"
                />
                {BULBS.map((bulb, index) => (
                    <g className={cn('b', lit === undefined ? undefined : index < lit ? 'on' : 'off')} key={bulb.x}>
                        <line x1={bulb.x} y1={bulb.y} x2={bulb.x} y2={bulb.y + 8} stroke="#120A2A" strokeWidth="2" />
                        <ellipse
                            cx={bulb.x}
                            cy={bulb.y + 15}
                            rx="6"
                            ry="8"
                            fill={bulb.fill}
                            stroke="#120A2A"
                            strokeWidth="2"
                        />
                    </g>
                ))}
            </svg>
        </div>
    );
});
