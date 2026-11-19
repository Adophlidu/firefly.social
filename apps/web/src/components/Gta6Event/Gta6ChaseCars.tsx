import { memo, type SVGProps, useId } from 'react';

const WHEELS = (
    <g fill="#07050f">
        <rect x="8" y="0.6" width="8" height="3.6" rx="1.4" />
        <rect x="8" y="17.8" width="8" height="3.6" rx="1.4" />
        <rect x="32" y="1" width="7" height="3.4" rx="1.4" />
        <rect x="32" y="17.6" width="7" height="3.4" rx="1.4" />
    </g>
);

/**
 * The getaway car: a top-down '80s Vice City convertible, nose pointing right (the direction
 * `offset-rotate: auto` treats as forward). The body takes `currentColor`, so each card
 * tints its own car.
 */
export const Gta6GetawayCar = memo(function Gta6GetawayCar(props: SVGProps<SVGSVGElement>) {
    const id = useId();
    const beam = `${id}-beam`;
    const shade = `${id}-shade`;
    const body =
        'M2 6.5C2 4.3 3.8 3 6 3h24c4 0 7 .6 10 1.8 3.5 1.4 6 3.4 6 6.2s-2.5 4.8 -6 6.2c-3 1.2 -6 1.8 -10 1.8H6c-2.2 0 -4 -1.3 -4 -3.5Z';

    return (
        <svg width="46" height="21" viewBox="0 0 48 22" fill="none" overflow="visible" aria-hidden {...props}>
            <defs>
                <linearGradient id={beam} x1="45" y1="11" x2="72" y2="11" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff8d6" stopOpacity="0.5" />
                    <stop offset="1" stopColor="#fff8d6" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={shade} x1="24" y1="3" x2="24" y2="19" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#fff" stopOpacity="0.42" />
                    <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
                    <stop offset="1" stopColor="#000" stopOpacity="0.32" />
                </linearGradient>
            </defs>

            <path d="M44.5 5 72 -3v28L44.5 17Z" fill={`url(#${beam})`} />
            {WHEELS}

            <path d={body} fill="currentColor" />
            <path d={body} fill={`url(#${shade})`} />

            {/* Engine louvres on the rear deck, crease and vents on the hood */}
            <path d="M5 7.5v7M7 7v8M9 6.8v8.4M11 6.6v8.8" stroke="#000" strokeOpacity="0.3" strokeWidth="0.7" />
            <path d="M32 11h13" stroke="#fff" strokeOpacity="0.4" strokeWidth="0.6" />
            <path d="M34 8h3.5M34 14h3.5" stroke="#000" strokeOpacity="0.35" strokeWidth="0.8" />

            {/* Open cockpit: cream seats, steering wheel, raked windshield */}
            <rect x="13.5" y="5.2" width="15" height="11.6" rx="2.6" fill="#0d0a1c" />
            <rect x="15.6" y="6.5" width="6.4" height="4" rx="1.5" fill="#f6e7c8" />
            <rect x="15.6" y="11.5" width="6.4" height="4" rx="1.5" fill="#f6e7c8" />
            <path d="M16.4 7.3v2.4M16.4 12.3v2.4" stroke="#c7ae7f" strokeWidth="1.3" strokeLinecap="round" />
            <circle cx="24.8" cy="8.5" r="1.3" stroke="#cbd5e1" strokeWidth="0.6" />
            <path d="M27.4 5.4c3.2 1 4.4 3.2 4.4 5.6s-1.2 4.6 -4.4 5.6Z" fill="#a8f1ff" fillOpacity="0.6" />

            {/* Mirrors, headlights, tail lights */}
            <path d="M28.5 3.1 30 1.6h1.4v1.6ZM28.5 18.9l1.5 1.5h1.4v-1.6Z" fill="currentColor" />
            <rect x="42.3" y="6.2" width="2.3" height="1.6" rx="0.6" fill="#fffbe6" />
            <rect x="42.3" y="14.2" width="2.3" height="1.6" rx="0.6" fill="#fffbe6" />
            <rect x="2" y="5.2" width="1.4" height="3.6" rx="0.6" fill="#ff3b5c" />
            <rect x="2" y="13.2" width="1.4" height="3.6" rx="0.6" fill="#ff3b5c" />
        </svg>
    );
});

/** The police cruiser on its tail: black-and-white, with a flashing red and blue light bar. */
export const Gta6PoliceCar = memo(function Gta6PoliceCar(props: SVGProps<SVGSVGElement>) {
    const body = 'M2 6C2 4.2 3.6 3 5.6 3H38c4.5 0 8 2.6 8 8s-3.5 8 -8 8H5.6C3.6 19 2 17.8 2 16Z';

    return (
        <svg width="42" height="19" viewBox="0 0 48 22" fill="none" overflow="visible" aria-hidden {...props}>
            {WHEELS}
            <path d={body} fill="#1a2036" stroke="#7c89a8" strokeWidth="0.6" />
            {/* White doors and roof */}
            <path d="M14.5 3.3h16v15.4h-16Z" fill="#eef2f8" />
            <path d="M29.5 5.2c3 1.2 4 3.4 4 5.8s-1 4.6 -4 5.8Z" fill="#0d0a1c" />
            <path d="M15.5 5.6c-2.2 1.2 -2.8 3.2 -2.8 5.4s.6 4.2 2.8 5.4Z" fill="#0d0a1c" />
            <rect x="16.5" y="5.4" width="12" height="11.2" rx="2.2" fill="#f8fafc" />
            {/* Light bar */}
            <rect x="20.2" y="4.6" width="3.8" height="12.8" rx="1.2" fill="#0b0b14" />
            <rect className="gta6-siren-a" x="20.8" y="5.3" width="2.6" height="5.2" rx="0.9" fill="#ff2d4a" />
            <rect className="gta6-siren-b" x="20.8" y="11.5" width="2.6" height="5.2" rx="0.9" fill="#3b82ff" />
            <rect x="43.4" y="6" width="1.7" height="2" rx="0.6" fill="#fffbe6" />
            <rect x="43.4" y="14" width="1.7" height="2" rx="0.6" fill="#fffbe6" />
            <rect x="2" y="5.4" width="1.3" height="3.2" rx="0.6" fill="#ff3b5c" />
            <rect x="2" y="13.4" width="1.3" height="3.2" rx="0.6" fill="#ff3b5c" />
        </svg>
    );
});
