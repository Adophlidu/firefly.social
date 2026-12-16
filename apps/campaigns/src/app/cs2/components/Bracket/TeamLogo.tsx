'use client';

import { cn } from '@dimensiondev/utils/cn';
import { useCallback, useState } from 'react';

import nineZGlobant from '#/app/cs2/images/teams/9z_globant.webp';
import hundredThieves from '#/app/cs2/images/teams/100_thieves.svg?url';
import chinggisWarriors from '#/app/cs2/images/teams/chinggis_warriors.svg?url';
import dendele from '#/app/cs2/images/teams/dendele.webp';
import eternalFire from '#/app/cs2/images/teams/eternal_fire.svg?url';
import fazeClan from '#/app/cs2/images/teams/faze_clan.svg?url';
import flyquest from '#/app/cs2/images/teams/flyquest.svg?url';
import gosh from '#/app/cs2/images/teams/gosh.svg?url';
import heroic from '#/app/cs2/images/teams/heroic.webp';
import imperialEsports from '#/app/cs2/images/teams/imperial_esports.svg?url';
import liquid from '#/app/cs2/images/teams/liquid.svg?url';
import lynnVisionGaming from '#/app/cs2/images/teams/lynn_vision_gaming.svg?url';
import m80 from '#/app/cs2/images/teams/m80.webp';
import ninjasInPyjamas from '#/app/cs2/images/teams/ninjas_in_pyjamas.svg?url';
import pvision from '#/app/cs2/images/teams/pvision.svg?url';
import wildcard from '#/app/cs2/images/teams/wildcard.svg?url';

/**
 * PGL's own single-color team marks (from pglesports.com), keyed by PandaScore team id.
 * Drawn as a CSS mask over the campaign red, so cutouts stay readable.
 */
const PGL_LOGOS: Record<number, string> = {
    126452: hundredThieves.src,
    126709: nineZGlobant.src,
    134264: chinggisWarriors.src,
    138988: dendele.src,
    129413: eternalFire.src,
    3212: fazeClan.src,
    134746: flyquest.src,
    139562: gosh.src,
    3246: heroic.src,
    126377: imperialEsports.src,
    3213: liquid.src,
    126439: lynnVisionGaming.src,
    133435: m80.src,
    3218: ninjasInPyjamas.src,
    139565: pvision.src,
    135273: wildcard.src,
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

function maskStyle(src: string) {
    const mask = `url("${src}") center/contain no-repeat`;
    return { mask, WebkitMask: mask };
}

/** PGL's event mark for a slot whose team is not decided yet; colored by `currentColor`. */
export function TbdLogo({ size, className }: { size: number; className?: string }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 50.39 56.29"
            fill="currentColor"
            aria-hidden
            className={cn('shrink-0', className)}
        >
            <path d="M38.08,29.26l-5.48,1.72,4.4,3.87,2.38-2.4-1.31-3.2ZM0,1.31v32.55c0,.38.16.73.44.98l23.88,21.11c.5.44,1.24.44,1.74,0l23.89-21.11c.28-.25.44-.61.44-.98V1.31c0-.72-.59-1.31-1.31-1.31H1.31C.59,0,0,.59,0,1.31ZM2.24,1.6h14.23l-2.36,1.87H4.6s0,4.25-.02,7.57l-2.34,1.86V1.6ZM25.19,52.79L3.16,33.24l9.39-7.61-.04,4.35,20.32,16.14-7.63,6.66ZM34.21,44.91l-19.74-15.66.03-5.21,5.82-4.64,1.3-2.45,4.64,4.45,5.48.03-2.56,3.57,1,2.91,3.51,1.05,5-2.2.55-1.55v-.48l-3.2-3.2v-1.76l1.21,1.22h3.82l-6.7-6.42-.44-2.19-5.64-4.17-4.82,2.75v4h-3.45l-.96,3.25L2.24,31.29V14.69L18.55,1.72h13.29l.88,2.13-2.47,2.42,1.75,3.1,3.21,2.28.24,1.84,7.49,7.49-2.34,3.14-.41,3.45-.8,1.08,1.5,4.19-4.47,4.48-6.4-2.19,6.45,4.61,3.29-2.6,2.07.95-7.63,6.82ZM33.51,18.2l-3.19-2.47-1.42.23-3.12-1.83,3.81-1.05,1.18.99v.38l2.75,3.75ZM40.88,10.05l-1.49-.63-1.49.63.13-1.61-1.05-1.22,1.57-.37.84-1.38.84,1.38,1.57.37-1.06,1.22.13,1.61ZM48.15,32.27l-4.25,3.7-1.93-1,3.97-4.56-.08-26.79h-10.93l-.91-1.89h14.14v30.55ZM39.39,32.45l-1.31-3.2-5.48,1.72,4.4,3.87,2.38-2.4Z" />
        </svg>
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
                <TbdLogo size={size} className="text-cs2-faint" />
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
