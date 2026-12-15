'use client';

import type { GachaPullDraw } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { memo, type PointerEvent } from 'react';

import { SLAB_IN_RENDER, SLAB_RATIO } from '#/components/Cards/Gacha/Rip/ripTheme.js';
import { Image } from '#/esm/Image.js';

type RipSlabDraw = Pick<GachaPullDraw, 'name' | 'frontImageUrl' | 'tier'>;

interface RipSlabProps {
    /** `null` while the pull is still unknown: only the sealed back exists. */
    draw: RipSlabDraw | null;
    width: number;
    flipped: boolean;
    /** Extra full turns before the face lands; the rarer the card, the longer it spins. */
    spins?: number;
    /** 6-digit hex of the light the slab gives off. */
    glow: string;
    heat: number;
    grade: number;
    /** 0 to 1: how far the cracks of light have spread over the seal. */
    crack?: number;
    /** The revealed face follows the pointer (tilt, glare, foil). */
    interactive?: boolean;
    sizes: string;
    label?: string;
    onFlipped?: () => void;
    onClick?: () => void;
}

const RADIUS = '6% / 3.4%';
const CRACKS = [
    'M50 88 L44 70 L52 55 L41 38 L47 20 L40 0',
    'M50 88 L63 76 L70 60 L84 52 L100 38',
    'M50 88 L66 96 L74 112 L90 120 L100 136',
    'M50 88 L46 106 L56 122 L48 142 L55 160 L50 176',
    'M50 88 L34 94 L24 108 L10 112 L0 126',
    'M50 88 L36 80 L26 66 L12 62 L0 48',
    'M52 55 L62 44 L60 30',
    'M74 112 L70 128 L78 142',
    'M24 108 L22 124 L12 136',
    'M56 122 L68 130',
    'M26 66 L18 50',
];

/** The crop of the square render that leaves only the slab. */
const RENDER_CROP = {
    width: `${100 / SLAB_IN_RENDER.width}%`,
    left: `${(-SLAB_IN_RENDER.left / SLAB_IN_RENDER.width) * 100}%`,
    top: `${((-SLAB_IN_RENDER.top * SLAB_RATIO) / SLAB_IN_RENDER.width) * 100}%`,
};

/**
 * A graded slab: sealed (face down, cracking with light as the pull heats up) until `flipped`, then
 * the card render cropped to the slab, with a glare and, for the hot tiers, a foil that follow the pointer.
 */
export const RipSlab = memo(function RipSlab({
    draw,
    width,
    flipped,
    spins = 0,
    glow,
    heat,
    grade,
    crack = 0,
    interactive = false,
    sizes,
    label,
    onFlipped,
    onClick,
}: RipSlabProps) {
    const pointerX = useMotionValue(0.5);
    const pointerY = useMotionValue(0.5);
    const tiltX = useSpring(useTransform(pointerY, [0, 1], [11, -11]), { stiffness: 180, damping: 18 });
    const tiltY = useSpring(useTransform(pointerX, [0, 1], [-14, 14]), { stiffness: 180, damping: 18 });
    const glareX = useTransform(pointerX, (value) => `${value * 100}%`);
    const glareY = useTransform(pointerY, (value) => `${value * 100}%`);
    const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgba(255,255,255,0.42), rgba(255,255,255,0) 55%)`;
    const foilPosition = useMotionTemplate`${glareX} ${glareY}`;

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        if (!interactive) return;
        const rect = event.currentTarget.getBoundingClientRect();
        pointerX.set((event.clientX - rect.left) / rect.width);
        pointerY.set((event.clientY - rect.top) / rect.height);
    };
    const onPointerLeave = () => {
        pointerX.set(0.5);
        pointerY.set(0.5);
    };

    const lit = flipped ? 0.5 + heat * 0.12 : 0.3 + crack * 0.6;
    const Shell = onClick ? 'button' : 'div';

    return (
        <Shell
            type={onClick ? 'button' : undefined}
            aria-label={label}
            className={cn('relative block outline-none', onClick ? 'cursor-pointer' : null)}
            style={{ width, height: width / SLAB_RATIO, perspective: 1400 }}
            onClick={onClick}
        >
            <div
                className="absolute inset-[-12%] rounded-[30%] blur-2xl transition-[background-color,opacity] duration-500"
                style={{ backgroundColor: glow, opacity: lit * 0.55 }}
                aria-hidden
            />
            <motion.div
                className="absolute inset-0 [transform-style:preserve-3d]"
                style={interactive ? { rotateX: tiltX, rotateY: tiltY } : undefined}
                onPointerMove={onPointerMove}
                onPointerLeave={onPointerLeave}
            >
                <motion.div
                    className="absolute inset-0 [transform-style:preserve-3d]"
                    initial={false}
                    animate={{ rotateY: flipped ? 180 + spins * 360 : 0, y: flipped ? [0, -width * 0.09, 0] : 0 }}
                    transition={{ duration: 0.75 + spins * 0.6, ease: [0.2, 0.75, 0.15, 1] }}
                    onAnimationComplete={() => {
                        if (flipped) onFlipped?.();
                    }}
                >
                    {/* The seal */}
                    <div
                        className="absolute inset-0 overflow-hidden transition-shadow duration-500 [backface-visibility:hidden]"
                        style={{
                            borderRadius: RADIUS,
                            background: 'linear-gradient(155deg, #262142 0%, #100E1C 46%, #07060D 100%)',
                            boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.16), inset 0 0 ${width * 0.22}px ${glow}55, 0 0 ${width * 0.1}px ${glow}66`,
                        }}
                    >
                        {grade >= 2 ? (
                            <div
                                className="absolute inset-0 opacity-[0.09]"
                                style={{
                                    background:
                                        'repeating-conic-gradient(from 0deg at 50% 50%, #fff 0deg 1.2deg, transparent 1.2deg 6deg)',
                                }}
                            />
                        ) : null}
                        <div
                            className="absolute inset-x-[9%] top-[5%] h-[13%] rounded-[6%] transition-colors duration-500"
                            style={{
                                border: `1px solid ${grade >= 1 ? '#E9C46A88' : 'rgba(255,255,255,0.14)'}`,
                                background: 'linear-gradient(180deg, rgba(255,255,255,0.07), rgba(255,255,255,0.01))',
                            }}
                        />
                        <div
                            className="absolute inset-x-[9%] bottom-[7%] top-[22%] rounded-[5%]"
                            style={{ border: `1px solid ${grade >= 1 ? '#E9C46A55' : 'rgba(255,255,255,0.1)'}` }}
                        />
                        <div
                            className="absolute left-1/2 top-[58%] aspect-square w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-[box-shadow,border-color] duration-500"
                            style={{
                                border: `1px solid ${glow}99`,
                                boxShadow: `0 0 ${width * 0.16}px ${glow}88, inset 0 0 ${width * 0.12}px ${glow}66`,
                                background:
                                    'repeating-radial-gradient(circle, rgba(255,255,255,0.1) 0 1px, transparent 1px 7px)',
                            }}
                        />
                        <div
                            className="absolute left-1/2 top-[58%] aspect-square w-1/5 -translate-x-1/2 -translate-y-1/2 transition-colors duration-500"
                            style={{
                                backgroundColor: glow,
                                clipPath:
                                    'polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)',
                                filter: `drop-shadow(0 0 6px ${glow})`,
                            }}
                        />
                        <div
                            className="absolute inset-0 transition-opacity duration-300"
                            style={{
                                opacity: crack,
                                background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${glow}cc 12%, ${glow}00 55%)`,
                                mixBlendMode: 'screen',
                            }}
                        />
                        <svg
                            viewBox="0 0 100 176"
                            preserveAspectRatio="none"
                            className="absolute inset-0 size-full"
                            style={{ filter: `drop-shadow(0 0 3px ${glow}) drop-shadow(0 0 9px ${glow})` }}
                            aria-hidden
                        >
                            {CRACKS.map((path, index) => (
                                <motion.path
                                    key={path}
                                    d={path}
                                    fill="none"
                                    stroke="#ffffff"
                                    strokeWidth={index < 6 ? 1.1 : 0.7}
                                    strokeLinejoin="round"
                                    initial={false}
                                    animate={{
                                        pathLength: index < 6 ? crack : Math.max(0, crack * 1.6 - 0.6),
                                        opacity: crack > 0 ? 1 : 0,
                                    }}
                                    transition={{ duration: 0.45, ease: 'easeOut' }}
                                />
                            ))}
                        </svg>
                    </div>

                    {/* The card */}
                    <div
                        className="absolute inset-0 overflow-hidden bg-[#0B0B10] [backface-visibility:hidden] [transform:rotateY(180deg)]"
                        style={{
                            borderRadius: RADIUS,
                            boxShadow: `0 0 0 1px rgba(255,255,255,0.14), 0 ${width * 0.06}px ${width * 0.2}px rgba(0,0,0,0.6), 0 0 ${width * (0.1 + heat * 0.05)}px ${glow}${heat >= 2 ? 'cc' : '66'}`,
                        }}
                    >
                        {draw?.frontImageUrl ? (
                            <div className="absolute aspect-square" style={RENDER_CROP}>
                                <Image
                                    src={draw.frontImageUrl}
                                    alt={draw.name ?? ''}
                                    fill
                                    sizes={sizes}
                                    priority
                                    draggable={false}
                                    className="object-cover"
                                />
                            </div>
                        ) : (
                            <p className="absolute inset-0 flex items-center justify-center p-3 text-center text-sm font-medium text-white/80">
                                {draw?.name}
                            </p>
                        )}
                        {flipped && heat >= 3 ? (
                            <motion.div
                                className="pointer-events-none absolute inset-0 opacity-40 mix-blend-color-dodge"
                                style={{
                                    backgroundImage:
                                        'linear-gradient(115deg, transparent 20%, #ff5fa2 34%, #ffd75f 44%, #5fffc4 54%, #5fa8ff 64%, #c45fff 74%, transparent 88%)',
                                    backgroundSize: '260% 260%',
                                    backgroundPosition: foilPosition,
                                }}
                            />
                        ) : null}
                        {interactive ? (
                            <motion.div
                                className="pointer-events-none absolute inset-0 mix-blend-soft-light"
                                style={{ backgroundImage: glare }}
                            />
                        ) : null}
                        {flipped ? (
                            <motion.div
                                className="pointer-events-none absolute inset-y-[-20%] w-[55%] -skew-x-12"
                                style={{
                                    background:
                                        'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.75), rgba(255,255,255,0))',
                                }}
                                initial={{ left: '-70%' }}
                                animate={{ left: '130%' }}
                                transition={{ duration: 0.8, delay: 0.55 + spins * 0.6, ease: 'easeOut' }}
                            />
                        ) : null}
                    </div>
                </motion.div>
            </motion.div>
        </Shell>
    );
});
