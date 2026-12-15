'use client';

import { getPackBackgroundImageUrl } from '@dimensiondev/renaiss/getPackBackgroundImageUrl';
import type { CardPack, GachaPullDraw } from '@dimensiondev/renaiss/types';
import { cn } from '@dimensiondev/utils/cn';
import { Trans, useLingui } from '@lingui/react/macro';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { type KeyboardEvent, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import { GACHA_PRIMARY_BUTTON_CLASS } from '#/components/Cards/Gacha/GachaCardShowcase.js';
import { RipParticles, type RipParticlesHandle } from '#/components/Cards/Gacha/Rip/RipParticles.js';
import { RipSlab } from '#/components/Cards/Gacha/Rip/RipSlab.js';
import {
    getGlowLadder,
    getPackGrade,
    getTierGlow,
    getTierHeat,
    getTierMark,
    NEUTRAL_GLOW,
    SLAB_IN_RENDER,
    SLAB_RATIO,
} from '#/components/Cards/Gacha/Rip/ripTheme.js';
import { confettiWithRealistic } from '#/helpers/confetti.js';

/** The element of the result modal the revealed card flies into. */
const RIP_HANDOFF_TARGET = 'data-gacha-result-card';

type Stage = 'charge' | 'ignite' | 'burst' | 'reveal' | 'handoff';

interface RipStageProps {
    pack: Pick<CardPack, 'priceInUsdt' | 'packBannerVideoUrl'>;
    quantity: number;
    /** `null` until the pull has resolved. */
    draws: GachaPullDraw[] | null;
    /** The reveal is over (or was skipped): open the result. The stage then flies its card into it. */
    onContinue: () => void;
    /** The stage has faded out and can be unmounted. */
    onExited: () => void;
}

/** The seal never breaks sooner than this, however fast the pull resolves. */
const MIN_CHARGE = 1_500;
const STEP_INTERVAL = 560;
const LAST_STEP_HOLD = 820;
const BURST_DURATION = 480;
const DENSITY = [1, 1.4, 1.9];
const STAGE_Z_INDEX = 99_990;
const SHARDS = Array.from({ length: 14 }, (_, index) => ({
    angle: (index / 14) * Math.PI * 2 + ((index * 37) % 10) / 14,
    distance: 240 + ((index * 53) % 7) * 34,
    spin: (index % 2 ? 1 : -1) * (160 + ((index * 29) % 5) * 50),
    scale: 0.7 + ((index * 17) % 6) / 8,
}));

function useViewport() {
    const [size, setSize] = useState(() => ({ width: window.innerWidth, height: window.innerHeight }));
    useEffect(() => {
        const onResize = () => setSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return size;
}

/** Where each card of a multi-pull lands, relative to the stage center. */
function layoutCards(count: number, viewport: { width: number; height: number }) {
    const narrow = viewport.width < 640;
    if (count === 1) {
        const width = Math.floor(Math.min(300, viewport.width * 0.62, (viewport.height - 300) * SLAB_RATIO));
        return { width, cells: [{ x: 0, y: 0 }] };
    }
    const columns = count <= 5 ? (narrow ? 3 : 5) : narrow ? 4 : 5;
    const rows = Math.ceil(count / columns);
    const gap = narrow ? 10 : 18;
    const availableWidth = Math.min(viewport.width - 32, 1040);
    const availableHeight = viewport.height - (narrow ? 190 : 220);
    const width = Math.floor(
        Math.min(
            (availableWidth - gap * (columns - 1)) / columns,
            ((availableHeight - gap * (rows - 1)) / rows) * SLAB_RATIO,
            180,
        ),
    );
    const height = width / SLAB_RATIO;
    const cells = Array.from({ length: count }, (_, index) => {
        const row = Math.floor(index / columns);
        const inRow = Math.min(columns, count - row * columns);
        return {
            x: ((index % columns) - (inRow - 1) / 2) * (width + gap),
            y: (row - (rows - 1) / 2) * (height + gap),
        };
    });
    return { width, cells };
}

/** Resolves the hand-off target once the result modal has stopped moving, or `null` when none shows up. */
async function waitForHandoffTarget(): Promise<DOMRect | null> {
    const deadline = performance.now() + 900;
    let previous: DOMRect | null = null;
    let stable = 0;
    while (performance.now() < deadline) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const rect = document.querySelector(`[${RIP_HANDOFF_TARGET}]`)?.getBoundingClientRect();
        if (!rect?.width) continue;
        stable =
            previous && Math.abs(previous.top - rect.top) < 0.5 && Math.abs(previous.width - rect.width) < 0.5
                ? stable + 1
                : 0;
        previous = rect;
        if (stable >= 3) return rect;
    }

    return previous;
}

function restoreFocus(previous: HTMLElement | null) {
    const disabled = previous instanceof HTMLButtonElement && previous.disabled;
    if (previous?.isConnected && !disabled) {
        previous.focus();
        return;
    }
    // The pack title (`PackRipPanel`) takes focus when the rip button cannot.
    document.querySelector<HTMLElement>('[data-rip-focus-fallback]')?.focus();
}

/**
 * The full-screen rip: a sealed slab charges while the pull is pending, climbs through the tier
 * colors once the result is in (stopping at the best tier pulled), breaks, and reveals the cards.
 * "Continue" opens the result modal and flies the card into it. The pack price sets how dense the
 * stage is; the tiers pulled set how far it escalates.
 */
export const RipStage = memo(function RipStage({ pack, quantity, draws, onContinue, onExited }: RipStageProps) {
    const { t } = useLingui();
    const reducedMotion = useReducedMotion();
    const viewport = useViewport();
    const containerRef = useRef<HTMLDivElement>(null);
    const actionRef = useRef<HTMLButtonElement>(null);
    const heroRef = useRef<HTMLDivElement>(null);
    const particlesRef = useRef<RipParticlesHandle>(null);
    const mountedAt = useRef(performance.now());

    const [stage, setStage] = useState<Stage>('charge');
    const [step, setStep] = useState(0);
    const [flipped, setFlipped] = useState<boolean[]>([]);
    /** The cards that have finished turning, by index. */
    const [landedCards, setLandedCards] = useState<ReadonlySet<number>>(() => new Set());
    const landed = landedCards.size;
    const [fly, setFly] = useState<{ x: number; y: number; scale: number } | null>(null);

    const single = quantity === 1;
    const grade = getPackGrade(pack);
    const density = DENSITY[grade];
    const background = getPackBackgroundImageUrl(pack);
    const layout = useMemo(() => layoutCards(quantity, viewport), [quantity, viewport]);
    const sealWidth = single
        ? layout.width
        : Math.floor(Math.min(220, viewport.width * 0.5, (viewport.height - 300) * SLAB_RATIO));

    const top = useMemo(() => {
        let best: GachaPullDraw | null = null;
        for (const draw of draws ?? []) {
            if (!best || getTierHeat(draw.tier) > getTierHeat(best.tier)) best = draw;
        }

        return best;
    }, [draws]);
    const topHeat = getTierHeat(top?.tier);
    const topGlow = top ? getTierGlow(top.tier) : NEUTRAL_GLOW;
    const ladder = useMemo(() => getGlowLadder(top?.tier), [top]);

    const count = draws?.length ?? 0;
    const done = stage === 'reveal' && count > 0 && landed >= count;
    const glow =
        stage === 'charge' ? NEUTRAL_GLOW : stage === 'ignite' ? ladder[Math.min(step, ladder.length - 1)] : topGlow;
    const intensity = stage === 'charge' ? 0 : stage === 'ignite' ? (step + 1) / 5 : (topHeat + 1) / 5;
    const crack = stage === 'ignite' ? Math.min(1, 0.3 + step * 0.2) : stage === 'burst' ? 1 : 0;
    const shake = reducedMotion ? 0 : stage === 'ignite' ? 1 + step * 1.6 : stage === 'burst' ? 7 + topHeat * 3 : 0;

    const flip = useCallback((index: number) => {
        setFlipped((value) => {
            if (value[index]) return value;
            const next = [...value];
            next[index] = true;
            return next;
        });
    }, []);

    // Lock the page, take focus, and hand it back on close (see `restoreFocus`).
    useEffect(() => {
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const container = containerRef.current;
        container?.focus();
        return () => {
            document.body.style.overflow = previousOverflow;
            // The result modal opens while the stage is leaving: focus it has taken stays with it.
            const active = document.activeElement;
            if (!active || active === document.body || container?.contains(active)) restoreFocus(previous);
        };
    }, []);

    useEffect(() => {
        if (stage === 'charge') particlesRef.current?.setFlow(reducedMotion ? 0 : 26 * density, NEUTRAL_GLOW);
    }, [stage, density, reducedMotion]);

    // The result is in: start climbing, but never before the seal has had its moment.
    useEffect(() => {
        if (stage !== 'charge' || !draws) return;
        const wait = reducedMotion ? 0 : Math.max(0, MIN_CHARGE - (performance.now() - mountedAt.current));
        const timer = setTimeout(() => {
            if (reducedMotion) {
                setFlipped(draws.map(() => true));
                setLandedCards(new Set(draws.map((_, index) => index)));
                setStage('reveal');
                return;
            }
            setStep(0);
            setStage('ignite');
        }, wait);
        return () => clearTimeout(timer);
    }, [stage, draws, reducedMotion]);

    // One tier color per step; the last one is the best tier of this pull.
    useEffect(() => {
        if (stage !== 'ignite') return;
        const last = step >= ladder.length - 1;
        particlesRef.current?.setFlow((60 + step * 60) * density, ladder[Math.min(step, ladder.length - 1)]);
        const timer = setTimeout(
            () => (last ? setStage('burst') : setStep((value) => value + 1)),
            last ? LAST_STEP_HOLD : STEP_INTERVAL,
        );
        return () => clearTimeout(timer);
    }, [stage, step, ladder, density]);

    useEffect(() => {
        if (stage !== 'burst') return;
        particlesRef.current?.setFlow(0, topGlow);
        particlesRef.current?.burst(
            Math.round((150 + topHeat * 90) * density),
            [topGlow, ladder[0]],
            560 + topHeat * 170,
        );
        const timer = setTimeout(() => setStage('reveal'), BURST_DURATION);
        return () => clearTimeout(timer);
    }, [stage, topGlow, topHeat, ladder, density]);

    // The cards turn on their own, coolest first; a hot card makes everyone wait a beat for it.
    useEffect(() => {
        if (stage !== 'reveal' || !draws || reducedMotion) return;
        particlesRef.current?.setFlow(0, topGlow);
        particlesRef.current?.setEmbers((5 + topHeat * 9) * density, topGlow);

        const order = draws
            .map((_, index) => index)
            .sort((a, b) => getTierHeat(draws[a].tier) - getTierHeat(draws[b].tier));
        const timers: Array<ReturnType<typeof setTimeout>> = [];
        let at = single ? 420 : 950;
        for (const index of order) {
            const heat = getTierHeat(draws[index].tier);
            if (heat >= 3) at += single ? 700 : 650;
            timers.push(setTimeout(() => flip(index), at));
            at += heat >= 3 ? 900 : 240;
        }

        return () => timers.forEach(clearTimeout);
    }, [stage, draws, reducedMotion, single, topGlow, topHeat, density, flip]);

    useEffect(() => {
        if (done) actionRef.current?.focus();
    }, [done]);

    const handoff = useCallback(async () => {
        setStage('handoff');
        if (draws) setFlipped(draws.map(() => true));
        particlesRef.current?.setFlow(0, topGlow);
        particlesRef.current?.setEmbers(0, topGlow);
        onContinue();

        const target = await waitForHandoffTarget();
        const from = heroRef.current?.getBoundingClientRect();
        if (target && from?.width) {
            const width = target.width * SLAB_IN_RENDER.width;
            const centerX = target.left + target.width * SLAB_IN_RENDER.left + width / 2;
            const centerY = target.top + target.height * SLAB_IN_RENDER.top + width / SLAB_RATIO / 2;
            setFly({
                x: centerX - (from.left + from.width / 2),
                y: centerY - (from.top + from.height / 2),
                scale: width / from.width,
            });
        } else {
            setFly({ x: 0, y: 0, scale: 0.9 });
        }
        setTimeout(onExited, 640);
    }, [draws, onContinue, onExited, topGlow]);

    /** Straight to the result, from any point once the pull has resolved. */
    const skip = () => {
        if (!draws || stage === 'handoff') return;
        void handoff();
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            skip();
            return;
        }
        // Trap focus: the action button is the only thing to land on.
        if (event.key === 'Tab') {
            event.preventDefault();
            (actionRef.current ?? containerRef.current)?.focus();
        }
    };

    const onLanded = (index: number) => {
        // A slab reports again when it is resized: count and celebrate each card once.
        if (landedCards.has(index)) return;
        setLandedCards((value) => new Set(value).add(index));
        if (getTierHeat(draws?.[index]?.tier) >= 3 && !reducedMotion) confettiWithRealistic();
    };

    const leaving = stage === 'handoff';
    const revealed = stage === 'reveal' || leaving;
    const sealVisible = !revealed || single;
    // A single pull only: behind a grid of cards the mark would be mostly hidden.
    const mark = single && (done || leaving) ? getTierMark(top?.tier) : null;
    const canSkip = !!draws && !done && !leaving;
    const rings = [2.1, 2.65, 3.2].slice(0, grade + 1);
    const heroDraw = draws?.[0] ?? null;

    return createPortal(
        <div
            ref={containerRef}
            role="dialog"
            aria-modal="true"
            aria-label={t`Opening the pack`}
            tabIndex={-1}
            className={cn('fixed inset-0 overflow-hidden outline-none', leaving ? 'pointer-events-none' : null)}
            style={{ zIndex: STAGE_Z_INDEX }}
            onKeyDown={onKeyDown}
        >
            <motion.div
                className="absolute inset-0"
                animate={{ opacity: leaving && fly ? 0 : 1 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
            >
                <div className="absolute inset-0 bg-[#07060D]" />
                {background ? (
                    <div
                        className="absolute inset-[-4%] bg-cover bg-center opacity-25 blur-md brightness-50 saturate-150"
                        style={{ backgroundImage: `url("${background}")` }}
                    />
                ) : null}
                <div
                    className="absolute inset-0 transition-opacity duration-500"
                    style={{
                        opacity: 0.25 + intensity * 0.6,
                        background: `radial-gradient(circle at 50% 48%, ${glow}66 0%, ${glow}1f 32%, transparent 62%)`,
                    }}
                />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,transparent_30%,rgba(3,2,8,0.92)_100%)]" />
            </motion.div>

            <motion.div
                className="absolute inset-0"
                animate={
                    shake
                        ? {
                              x: [0, shake, -shake, shake * 0.6, -shake * 0.6, 0],
                              y: [0, -shake * 0.6, shake * 0.5, -shake * 0.3, shake * 0.4, 0],
                          }
                        : { x: 0, y: 0 }
                }
                transition={shake ? { duration: 0.26, repeat: stage === 'burst' ? 1 : Infinity } : { duration: 0.1 }}
            >
                <motion.div
                    className="absolute inset-0"
                    animate={{ opacity: leaving ? 0 : 1 }}
                    transition={{ duration: 0.35 }}
                >
                    {/* Rays */}
                    {reducedMotion ? null : (
                        <motion.div
                            className="absolute left-1/2 top-[calc(50%-20px)] aspect-square w-[170vmax] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700"
                            style={{
                                opacity: stage === 'charge' ? 0 : 0.1 + intensity * 0.5,
                                background: `repeating-conic-gradient(from 0deg, ${glow}00 0deg, ${glow}66 3deg, ${glow}00 8deg, ${glow}00 15deg)`,
                                maskImage: 'radial-gradient(circle, #000 0%, transparent 58%)',
                                WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 58%)',
                            }}
                            animate={{ rotate: 360 }}
                            transition={{ duration: 46, ease: 'linear', repeat: Infinity }}
                        />
                    )}

                    {/* The tier, written large behind the cards */}
                    <AnimatePresence>
                        {mark ? (
                            <motion.p
                                key="mark"
                                className="absolute left-1/2 top-[calc(50%-20px)] select-none whitespace-nowrap font-extrabold leading-none text-transparent"
                                style={{
                                    fontSize: mark.length === 1 ? 'min(82vh, 84vw)' : 'min(19vw, 34vh)',
                                    WebkitTextStroke: `2px ${topGlow}`,
                                    filter: `drop-shadow(0 0 28px ${topGlow})`,
                                    x: '-50%',
                                    y: '-50%',
                                }}
                                initial={{ scale: 1.7, opacity: 0 }}
                                animate={{ scale: 1, opacity: 0.28 + topHeat * 0.07 }}
                                transition={{ type: 'spring', stiffness: 160, damping: 16 }}
                                aria-hidden
                            >
                                {mark}
                            </motion.p>
                        ) : null}
                    </AnimatePresence>

                    {/* Rings around the seal */}
                    {sealVisible && !reducedMotion
                        ? rings.map((size, index) => (
                              <motion.div
                                  key={size}
                                  className="absolute left-1/2 top-[calc(50%-20px)] rounded-full transition-opacity duration-500"
                                  style={{
                                      width: sealWidth * size,
                                      height: sealWidth * size,
                                      marginLeft: (-sealWidth * size) / 2,
                                      marginTop: (-sealWidth * size) / 2,
                                      opacity: revealed ? 0.25 : 0.5 + intensity * 0.5,
                                      background: `conic-gradient(from 0deg, ${glow} 0deg, ${glow}00 70deg, ${glow}00 180deg, ${glow}aa 200deg, ${glow}00 260deg)`,
                                      maskImage:
                                          'radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1.5px))',
                                      WebkitMaskImage:
                                          'radial-gradient(farthest-side, transparent calc(100% - 1.5px), #000 calc(100% - 1.5px))',
                                  }}
                                  animate={{ rotate: index % 2 ? -360 : 360 }}
                                  transition={{
                                      duration: (9 + index * 5) / (1 + intensity * 2.5),
                                      ease: 'linear',
                                      repeat: Infinity,
                                  }}
                              />
                          ))
                        : null}

                    {/* A pulse on every step up, and a shockwave when the seal breaks */}
                    {stage === 'ignite' || stage === 'burst' ? (
                        <motion.div
                            key={`pulse-${stage}-${step}`}
                            className="absolute left-1/2 top-[calc(50%-20px)] rounded-full"
                            style={{
                                width: sealWidth * 1.4,
                                height: sealWidth * 1.4,
                                marginLeft: -sealWidth * 0.7,
                                marginTop: -sealWidth * 0.7,
                                border: `2px solid ${glow}`,
                                boxShadow: `0 0 30px ${glow}, inset 0 0 30px ${glow}`,
                            }}
                            initial={{ scale: 0.6, opacity: 0.9 }}
                            animate={{ scale: stage === 'burst' ? 7 : 3, opacity: 0 }}
                            transition={{ duration: stage === 'burst' ? 0.8 : 0.6, ease: 'easeOut' }}
                        />
                    ) : null}
                </motion.div>

                <RipParticles ref={particlesRef} originY={(viewport.height / 2 - 20) / viewport.height} />

                {/* Shards of the seal */}
                {stage === 'burst' || (stage === 'reveal' && landed === 0)
                    ? SHARDS.map((shard, index) => (
                          <motion.div
                              key={index}
                              className="absolute left-1/2 top-[calc(50%-20px)]"
                              style={{
                                  width: sealWidth * 0.2 * shard.scale,
                                  height: sealWidth * 0.3 * shard.scale,
                                  background: 'linear-gradient(155deg, #3A3364, #0E0C1A)',
                                  clipPath:
                                      index % 2
                                          ? 'polygon(0 0, 100% 22%, 38% 100%)'
                                          : 'polygon(22% 0, 100% 60%, 0 100%)',
                                  filter: `drop-shadow(0 0 6px ${topGlow})`,
                              }}
                              initial={{ x: '-50%', y: '-50%', rotate: 0, opacity: 1 }}
                              animate={{
                                  x: Math.cos(shard.angle) * shard.distance * (viewport.width < 640 ? 0.6 : 1),
                                  y: Math.sin(shard.angle) * shard.distance,
                                  rotate: shard.spin,
                                  opacity: 0,
                              }}
                              transition={{ duration: 0.85, ease: [0.1, 0.7, 0.3, 1] }}
                          />
                      ))
                    : null}

                {/* The seal, and for a single pull the card it turns into */}
                <div className="absolute left-1/2 top-[calc(50%-20px)] -translate-x-1/2 -translate-y-1/2">
                    <AnimatePresence>
                        {sealVisible ? (
                            <motion.div
                                key="seal"
                                ref={single ? heroRef : undefined}
                                className="relative"
                                exit={{ scale: 1.6, opacity: 0, transition: { duration: 0.3 } }}
                            >
                                <motion.div
                                    animate={
                                        fly
                                            ? { x: fly.x, y: fly.y, scale: fly.scale, opacity: [1, 1, 0] }
                                            : revealed || reducedMotion
                                              ? { y: 0, scale: 1, rotate: 0 }
                                              : {
                                                    y: [0, -10, 0],
                                                    scale: 1 + (stage === 'charge' ? 0 : (step + 1) * 0.025),
                                                    rotate: [-1, 1, -1],
                                                }
                                    }
                                    transition={
                                        fly
                                            ? {
                                                  duration: 0.58,
                                                  ease: [0.3, 0.1, 0.2, 1],
                                                  opacity: { duration: 0.6, times: [0, 0.82, 1] },
                                              }
                                            : revealed || reducedMotion
                                              ? { duration: 0.3 }
                                              : {
                                                    duration: 3.2 / (1 + intensity * 3),
                                                    ease: 'easeInOut',
                                                    repeat: Infinity,
                                                }
                                    }
                                >
                                    {!single && !reducedMotion
                                        ? [2, 1].map((offset) => (
                                              <div
                                                  key={offset}
                                                  className="absolute inset-0 border border-white/10 bg-[#0E0C1A]"
                                                  style={{
                                                      borderRadius: '6% / 3.4%',
                                                      transform: `translate(${offset * 7}px, ${offset * 7}px) rotate(${offset * 2.5}deg)`,
                                                  }}
                                              />
                                          ))
                                        : null}
                                    <RipSlab
                                        draw={single ? heroDraw : null}
                                        width={sealWidth}
                                        flipped={single ? !!flipped[0] : false}
                                        spins={topHeat >= 4 ? 2 : topHeat >= 3 ? 1 : 0}
                                        glow={glow}
                                        heat={topHeat}
                                        grade={grade}
                                        crack={crack}
                                        interactive={single ? done : false}
                                        sizes="620px"
                                        onFlipped={() => onLanded(0)}
                                    />
                                </motion.div>
                            </motion.div>
                        ) : null}
                    </AnimatePresence>
                </div>

                {/* The cards of a multi-pull, dealt out of the seal */}
                {!single && revealed && draws
                    ? draws.map((draw, index) => {
                          const cell = layout.cells[index] ?? { x: 0, y: 0 };
                          const hero = index === 0;
                          const heat = getTierHeat(draw.tier);
                          return (
                              <div
                                  key={index}
                                  ref={hero ? heroRef : undefined}
                                  className="absolute left-1/2 top-[calc(50%-20px)]"
                                  style={{
                                      width: layout.width,
                                      height: layout.width / SLAB_RATIO,
                                      marginLeft: cell.x - layout.width / 2,
                                      marginTop: cell.y - layout.width / SLAB_RATIO / 2,
                                      zIndex: flipped[index] && heat >= 3 ? 2 : 1,
                                  }}
                              >
                                  <motion.div
                                      initial={
                                          reducedMotion
                                              ? false
                                              : {
                                                    x: -cell.x,
                                                    y: -cell.y,
                                                    scale: 0.3,
                                                    opacity: 0,
                                                    rotate: (index % 2 ? 1 : -1) * 24,
                                                }
                                      }
                                      animate={
                                          fly
                                              ? hero
                                                  ? {
                                                        x: fly.x,
                                                        y: fly.y,
                                                        scale: fly.scale,
                                                        opacity: [1, 1, 0],
                                                        rotate: 0,
                                                    }
                                                  : { opacity: 0, scale: 0.92 }
                                              : { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }
                                      }
                                      transition={
                                          fly
                                              ? hero
                                                  ? {
                                                        duration: 0.58,
                                                        ease: [0.3, 0.1, 0.2, 1],
                                                        opacity: { duration: 0.6, times: [0, 0.82, 1] },
                                                    }
                                                  : { duration: 0.25 }
                                              : { type: 'spring', stiffness: 170, damping: 19, delay: index * 0.055 }
                                      }
                                  >
                                      <RipSlab
                                          draw={draw}
                                          width={layout.width}
                                          flipped={!!flipped[index]}
                                          spins={heat >= 3 ? 1 : 0}
                                          glow={flipped[index] ? getTierGlow(draw.tier) : NEUTRAL_GLOW}
                                          heat={flipped[index] ? heat : 0}
                                          grade={grade}
                                          sizes="380px"
                                          label={
                                              flipped[index] ? (draw.name ?? undefined) : t`Reveal card ${index + 1}`
                                          }
                                          onClick={flipped[index] ? undefined : () => flip(index)}
                                          onFlipped={() => onLanded(index)}
                                      />
                                  </motion.div>
                              </div>
                          );
                      })
                    : null}
            </motion.div>

            {/* The flash when the seal breaks */}
            {stage === 'burst' || stage === 'reveal' ? (
                <motion.div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background: `radial-gradient(circle at 50% 48%, #ffffff 0%, ${topGlow} 45%, ${topGlow}00 90%)`,
                    }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: reducedMotion ? 0 : [0, 0.95, 0] }}
                    transition={{ duration: 0.9, times: [0, 0.14, 1], ease: 'easeOut' }}
                />
            ) : null}

            {/* Captions and actions */}
            <motion.div
                className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 px-4 pb-7 md:pb-10"
                animate={{ opacity: leaving ? 0 : 1 }}
                transition={{ duration: 0.2 }}
            >
                {single && done && heroDraw ? (
                    <motion.div
                        className="flex max-w-[min(520px,92vw)] flex-col items-center gap-2 text-center"
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: 'easeOut' }}
                    >
                        {getTierMark(heroDraw.tier) ? (
                            <span
                                className="rounded-full px-3 py-0.5 text-xs font-semibold text-white"
                                style={{ backgroundColor: topGlow }}
                            >
                                {getTierMark(heroDraw.tier)?.length === 1 ? (
                                    <Trans>Tier {getTierMark(heroDraw.tier)}</Trans>
                                ) : (
                                    getTierMark(heroDraw.tier)
                                )}
                            </span>
                        ) : null}
                        <p className="text-lg font-semibold leading-6 text-white">{heroDraw.name}</p>
                    </motion.div>
                ) : null}
                {done ? (
                    <motion.button
                        ref={actionRef}
                        type="button"
                        className={cn(
                            GACHA_PRIMARY_BUTTON_CLASS,
                            'min-w-[220px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                        )}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.15, ease: 'easeOut' }}
                        onClick={() => void handoff()}
                    >
                        <Trans>Continue</Trans>
                    </motion.button>
                ) : !revealed ? (
                    <p className="text-sm font-medium text-white/80" aria-live="polite">
                        <Trans>Opening the pack...</Trans>
                    </p>
                ) : null}
            </motion.div>
            {canSkip ? (
                <button
                    ref={actionRef}
                    type="button"
                    className="absolute right-4 top-4 flex h-10 items-center justify-center rounded-full bg-white/10 px-5 text-sm font-medium text-white ring-1 ring-white/30 backdrop-blur-md transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white md:right-8 md:top-8"
                    onClick={skip}
                >
                    <Trans>Skip</Trans>
                </button>
            ) : null}
        </div>,
        document.body,
    );
});
