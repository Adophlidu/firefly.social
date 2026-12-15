import { cn } from '@dimensiondev/utils/cn';
import { type CSSProperties, memo } from 'react';

const INK = '#120A2A';

/** Bits of the year that keep dropping into the open box: a post, a like, a coin, a star, a snowflake. */
function Items() {
    return (
        <>
            <g className="gift-item" style={{ '--x': '62px', '--d': '0s' } as CSSProperties}>
                <path
                    d="M-11 -9 H11 A4 4 0 0 1 15 -5 V5 A4 4 0 0 1 11 9 H-2 L-8 14 V9 H-11 A4 4 0 0 1 -15 5 V-5 A4 4 0 0 1 -11 -9 Z"
                    fill="#fff"
                    stroke={INK}
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
            </g>
            <g className="gift-item" style={{ '--x': '128px', '--d': '0.5s' } as CSSProperties}>
                <path
                    d="M0 12 C-14 2 -14 -10 -6 -11 C-2 -11.5 0 -8 0 -6 C0 -8 2 -11.5 6 -11 C14 -10 14 2 0 12 Z"
                    fill="#E8263B"
                    stroke={INK}
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
            </g>
            <g className="gift-item" style={{ '--x': '96px', '--d': '1s' } as CSSProperties}>
                <circle r="12" fill="#FF6A1A" stroke={INK} strokeWidth="3" />
                <path d="M-4 -5 H4 M-4 0 H4 M0 -8 V8" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="gift-item" style={{ '--x': '74px', '--d': '1.5s' } as CSSProperties}>
                <path
                    d="M0 -13 L3.8 -4.5 L13 -4 L6 2.2 L8 11 L0 6.4 L-8 11 L-6 2.2 L-13 -4 L-3.8 -4.5 Z"
                    fill="#FFE23D"
                    stroke={INK}
                    strokeWidth="3"
                    strokeLinejoin="round"
                />
            </g>
            <g className="gift-item" style={{ '--x': '118px', '--d': '2s' } as CSSProperties}>
                <path
                    d="M0 -12 V12 M-10.4 -6 L10.4 6 M-10.4 6 L10.4 -6"
                    stroke="#fff"
                    strokeWidth="4"
                    strokeLinecap="round"
                />
            </g>
        </>
    );
}

const CONFETTI = [
    { dx: -96, dy: -70, fill: '#FF3D9A' },
    { dx: -62, dy: -118, fill: '#FFE23D' },
    { dx: -20, dy: -140, fill: '#16E08A' },
    { dx: 24, dy: -136, fill: '#fff' },
    { dx: 64, dy: -114, fill: '#FF6A1A' },
    { dx: 98, dy: -66, fill: '#16E08A' },
    { dx: -112, dy: -12, fill: '#FFE23D' },
    { dx: 114, dy: -14, fill: '#FF3D9A' },
    { dx: -40, dy: -80, fill: '#fff' },
    { dx: 42, dy: -78, fill: '#FFE23D' },
] as const;

interface Props {
    /** Everything is in: close the lid, tie the bow, then pop it open. */
    done: boolean;
}

/** The year being wrapped: items drop into an open gift box until the review is ready, then it is unwrapped. */
export const GiftLoader = memo(function GiftLoader({ done }: Props) {
    return (
        <svg className={cn('gift-loader', { done })} viewBox="0 0 190 210" aria-hidden>
            {/* The open top, behind the items so they fall in. */}
            <rect x="26" y="104" width="138" height="14" rx="4" fill="#B8A200" stroke={INK} strokeWidth="5" />
            <Items />
            <g className="gift-box">
                <rect x="26" y="112" width="138" height="88" rx="8" fill="#FFE23D" stroke={INK} strokeWidth="5" />
                <rect x="83" y="112" width="24" height="88" fill="#E8263B" stroke={INK} strokeWidth="4" />
            </g>
            <g className="gift-lid">
                <rect x="16" y="86" width="158" height="30" rx="8" fill="#FFE23D" stroke={INK} strokeWidth="5" />
                <rect x="83" y="86" width="24" height="30" fill="#E8263B" stroke={INK} strokeWidth="4" />
                <g className="gift-bow">
                    <path
                        d="M95 86 C78 58 54 66 62 80 C66 88 84 88 95 86 Z"
                        fill="#E8263B"
                        stroke={INK}
                        strokeWidth="4"
                        strokeLinejoin="round"
                    />
                    <path
                        d="M95 86 C112 58 136 66 128 80 C124 88 106 88 95 86 Z"
                        fill="#E8263B"
                        stroke={INK}
                        strokeWidth="4"
                        strokeLinejoin="round"
                    />
                    <circle cx="95" cy="84" r="7" fill="#E8263B" stroke={INK} strokeWidth="4" />
                </g>
            </g>
            <g className="gift-confetti">
                {CONFETTI.map((piece) => (
                    <circle
                        key={`${piece.dx}-${piece.dy}`}
                        cx="95"
                        cy="100"
                        r="8"
                        fill={piece.fill}
                        stroke={INK}
                        strokeWidth="2.5"
                        style={{ '--dx': `${piece.dx}px`, '--dy': `${piece.dy}px` } as CSSProperties}
                    />
                ))}
            </g>
        </svg>
    );
});
