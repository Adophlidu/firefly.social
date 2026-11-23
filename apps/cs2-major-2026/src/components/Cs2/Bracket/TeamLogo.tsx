'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useCallback, useState } from 'react';

const TINT_FILTER_ID = 'cs2-team-logo-tint';

/**
 * Fills every logo with solid #e6101d: RGB is replaced by the constant red and only the
 * source alpha is kept, so each logo becomes a flat red silhouette. Rendered once per page.
 */
export function TeamLogoTintFilter() {
    const values = [0xe6, 0x10, 0x1d]
        .map((c) => `0 0 0 0 ${+(c / 255).toFixed(4)}`)
        .concat('0 0 0 1 0')
        .join(' ');
    return (
        <svg width="0" height="0" className="absolute" aria-hidden>
            <filter id={TINT_FILTER_ID} colorInterpolationFilters="sRGB">
                <feColorMatrix type="matrix" values={values} />
            </filter>
        </svg>
    );
}

/**
 * Per-team scale for logos whose source image skews equal-area sizing:
 * 126452 = 100 Thieves (wide transparent margin), 139562 = GOSH (solid shield, no margin).
 */
const LOGO_SCALE: Record<number, number> = { 126452: 1.3, 139562: 0.85 };

/** Wide logos may spill past the square slot by this much so they keep the same visual weight. */
const SLOT_WIDTH_RATIO = 1.3;
/** Side of the square every logo's area is normalized to, relative to `size`. */
const TARGET_RATIO = 0.9;

/**
 * Equal-area sizing: a wide wordmark and a tall crest end up with roughly the
 * same ink, instead of `object-contain` shrinking the wide one to a sliver.
 */
function fitLogo(aspect: number, size: number) {
    const target = size * TARGET_RATIO;
    let width = target * Math.sqrt(aspect);
    let height = width / aspect;
    if (height > size) {
        height = size;
        width = height * aspect;
    }
    const maxWidth = size * SLOT_WIDTH_RATIO;
    if (width > maxWidth) {
        width = maxWidth;
        height = width / aspect;
    }
    return { width: Math.round(width), height: Math.round(height) };
}

interface TeamLogoProps {
    teamId?: number | null;
    logo: string | null;
    name: string;
    size?: number;
    className?: string;
}

/** Shield placeholder for a slot whose team is not decided yet. */
function PlaceholderShield({ size }: { size: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
                d="M12 2.5 4 5.5v6.2c0 4.6 3.3 8.6 8 9.8 4.7-1.2 8-5.2 8-9.8V5.5l-8-3Z"
                fill="#1e293b"
                stroke="#475569"
                strokeWidth={1.2}
            />
            <path d="M12 6v11M8 9h8" stroke="#475569" strokeWidth={1.2} strokeLinecap="round" />
        </svg>
    );
}

export function TeamLogo({ teamId, logo, name, size = 20, className }: TeamLogoProps) {
    const [measured, setMeasured] = useState<{ src: string; aspect: number } | null>(null);
    const aspect = measured?.src === logo ? measured.aspect : null;

    // Also reads an image that finished loading before hydration, when onLoad never fires.
    const measure = useCallback((img: HTMLImageElement | null) => {
        if (img?.complete && img.naturalWidth && img.naturalHeight)
            setMeasured({ src: img.currentSrc || img.src, aspect: img.naturalWidth / img.naturalHeight });
    }, []);

    if (!logo) {
        return (
            <span
                className={cn('inline-flex shrink-0 items-center justify-center', className)}
                style={{ width: Math.round(size * SLOT_WIDTH_RATIO), height: size }}
            >
                <PlaceholderShield size={size} />
            </span>
        );
    }

    const fitted = aspect ? fitLogo(aspect, size) : { width: size, height: size };
    const scale = (teamId && LOGO_SCALE[teamId]) || 1;
    const box = { width: Math.round(fitted.width * scale), height: Math.round(fitted.height * scale) };
    return (
        <span
            className={cn('inline-flex shrink-0 items-center justify-center', className)}
            style={{ width: Math.round(size * SLOT_WIDTH_RATIO), height: size }}
        >
            {/* eslint-disable-next-line @next/next/no-img-element -- PandaScore CDN logos, small and already sized. */}
            <img
                ref={measure}
                src={logo}
                alt={name}
                width={box.width}
                height={box.height}
                loading="lazy"
                onLoad={(event) => measure(event.currentTarget)}
                className="shrink-0 object-contain"
                style={{
                    width: box.width,
                    height: box.height,
                    filter: `url(#${TINT_FILTER_ID})`,
                }}
            />
        </span>
    );
}
