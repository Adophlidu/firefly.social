'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useCallback, useState } from 'react';

/**
 * PGL's own single-color team marks (from pglesports.com), keyed by PandaScore team id.
 * Drawn as a CSS mask over the campaign red, so cutouts stay readable.
 */
const PGL_LOGOS: Record<number, string> = {
    126452: '100_thieves.svg',
    126709: '9z_globant.webp',
    134264: 'chinggis_warriors.svg',
    138988: 'dendele.webp',
    129413: 'eternal_fire.svg',
    3212: 'faze_clan.svg',
    134746: 'flyquest.svg',
    139562: 'gosh.svg',
    3246: 'heroic.webp',
    126377: 'imperial_esports.svg',
    3213: 'liquid.svg',
    126439: 'lynn_vision_gaming.svg',
    133435: 'm80.webp',
    3218: 'ninjas_in_pyjamas.svg',
    139565: 'pvision.svg',
    135273: 'wildcard.svg',
};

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
    /** Mark color; `white` for logos drawn on a red tile. */
    tone?: 'red' | 'white';
    className?: string;
}

function maskStyle(file: string) {
    const mask = `url(/cs2-iframe/cs2-assets/teams/${file}) center/contain no-repeat`;
    return { mask, WebkitMask: mask };
}

/** PGL's event mark for a slot whose team is not decided yet; the background class sets its color. */
export function TbdLogo({ size, className }: { size: number; className?: string }) {
    return (
        <span
            aria-hidden
            className={cn('inline-block shrink-0', className)}
            style={{ width: size, height: size, ...maskStyle('tbd.svg') }}
        />
    );
}

export function TeamLogo({ teamId, logo, name, size = 20, tone = 'red', className }: TeamLogoProps) {
    const [measured, setMeasured] = useState<{ src: string; aspect: number } | null>(null);
    const aspect = measured?.src === logo ? measured.aspect : null;

    // Also reads an image that finished loading before hydration, when onLoad never fires.
    const measure = useCallback((img: HTMLImageElement | null) => {
        if (img?.complete && img.naturalWidth && img.naturalHeight)
            setMeasured({ src: img.currentSrc || img.src, aspect: img.naturalWidth / img.naturalHeight });
    }, []);

    const pglLogo = teamId ? PGL_LOGOS[teamId] : undefined;
    if (pglLogo) {
        return (
            <span
                role="img"
                aria-label={name}
                className={cn(tone === 'white' ? 'bg-white' : 'bg-cs2-red', 'inline-block shrink-0', className)}
                style={{
                    width: Math.round(size * SLOT_WIDTH_RATIO),
                    height: size,
                    ...maskStyle(pglLogo),
                }}
            />
        );
    }

    if (!logo) {
        return (
            <span
                className={cn('inline-flex shrink-0 items-center justify-center', className)}
                style={{ width: Math.round(size * SLOT_WIDTH_RATIO), height: size }}
            >
                <TbdLogo size={size} className="bg-[#3a3b3a]" />
            </span>
        );
    }

    // Teams PGL has no mark for yet fall back to the PandaScore logo filled solid red.
    const fitted = aspect ? fitLogo(aspect, size) : { width: size, height: size };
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
                width={fitted.width}
                height={fitted.height}
                loading="lazy"
                onLoad={(event) => measure(event.currentTarget)}
                className="shrink-0 object-contain"
                style={{
                    width: fitted.width,
                    height: fitted.height,
                    filter: tone === 'white' ? 'brightness(0) invert(1)' : `url(#${TINT_FILTER_ID})`,
                }}
            />
        </span>
    );
}
