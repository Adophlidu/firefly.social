/**
 * Pure maths of the Christmas skin's like burst and publish confetti: particle seeds, their motion
 * over time, and the shape paths. The canvas drawing lives in `FestiveBurstLayer`.
 */

type BurstParticleKind = 'crystal' | 'ember';

export interface BurstParticle {
    kind: BurstParticleKind;
    /** Launch direction in radians (0 = right, clockwise because canvas y grows downward). */
    angle: number;
    /** Launch speed in px/s; drag brings it to rest at `speed / BURST_DRAG` px. */
    speed: number;
    /** Crystal arm length or ember radius, in px. */
    size: number;
    rotation: number;
    /** Spin in radians per second. */
    spin: number;
    /** Lifetime share (0–1) at which the particle starts to fade, so they do not vanish in unison. */
    fadeFrom: number;
}

export const BURST_DURATION_MS = 720;
export const BURST_MAX_CONCURRENT = 4;

const BURST_DRAG = 4.2;
const BURST_GRAVITY = 70;

type Random = () => number;

function between(random: Random, min: number, max: number) {
    return min + random() * (max - min);
}

/**
 * 6–10 particles, roughly evenly spread around the circle (a jittered ring reads as a burst;
 * fully random angles clump), alternating snow crystals and gold embers.
 */
export function createBurstParticles(random: Random = Math.random): BurstParticle[] {
    const count = 6 + Math.floor(random() * 5);
    const offset = random() * Math.PI * 2;
    return Array.from({ length: count }, (_, index) => {
        const kind: BurstParticleKind = index % 2 === 0 ? 'crystal' : 'ember';
        return {
            kind,
            angle: offset + (index / count) * Math.PI * 2 + between(random, -0.25, 0.25),
            speed: between(random, 150, 215),
            size: kind === 'crystal' ? between(random, 3.6, 5.2) : between(random, 1.5, 2.4),
            rotation: random() * Math.PI,
            spin: between(random, -4, 4),
            fadeFrom: between(random, 0.35, 0.55),
        };
    });
}

export interface ParticleFrame {
    x: number;
    y: number;
    rotation: number;
    alpha: number;
    scale: number;
}

/** Position relative to the burst origin `elapsedMs` after launch: drag-damped flight plus a light fall. */
export function particleAt(particle: BurstParticle, elapsedMs: number): ParticleFrame {
    const t = Math.max(0, elapsedMs) / 1000;
    const progress = Math.min(1, elapsedMs / BURST_DURATION_MS);
    const travel = (particle.speed * (1 - Math.exp(-BURST_DRAG * t))) / BURST_DRAG;
    const fade =
        progress <= particle.fadeFrom ? 1 : Math.max(0, 1 - (progress - particle.fadeFrom) / (1 - particle.fadeFrom));
    return {
        x: Math.cos(particle.angle) * travel,
        y: Math.sin(particle.angle) * travel + 0.5 * BURST_GRAVITY * t * t,
        rotation: particle.rotation + particle.spin * t,
        alpha: fade * fade,
        // Pops in over the first 12% so the particles seem to come out of the icon, not appear on it.
        scale: Math.min(1, progress / 0.12),
    };
}

function round(value: number) {
    return Math.round(value * 100) / 100;
}

/**
 * A filled six-arm snow crystal centred on 0,0: each arm is a thin diamond with two side twigs,
 * because canvas-confetti fills its path shapes and cannot stroke lines.
 */
export function snowCrystalPath(radius = 10): string {
    const width = radius * 0.13;
    const twigAt = radius * 0.55;
    const twigLength = radius * 0.32;
    const parts: string[] = [];
    for (let arm = 0; arm < 6; arm += 1) {
        const angle = (arm * Math.PI) / 3;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const point = (along: number, across: number) =>
            `${round(cos * along - sin * across)} ${round(sin * along + cos * across)}`;
        parts.push(`M${point(0, -width)} L${point(radius, 0)} L${point(0, width)} Z`);

        for (const side of [-1, 1]) {
            const tipAlong = twigAt + twigLength * Math.cos(Math.PI / 3);
            const tipAcross = side * twigLength * Math.sin(Math.PI / 3);
            parts.push(`M${point(twigAt - width, 0)} L${point(tipAlong, tipAcross)} L${point(twigAt + width, 0)} Z`);
        }
    }

    return parts.join(' ');
}

/** A five-point star centred on 0,0. */
export function starPath(radius = 10, innerRatio = 0.45): string {
    const points: string[] = [];
    for (let index = 0; index < 10; index += 1) {
        const r = index % 2 === 0 ? radius : radius * innerRatio;
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        points.push(`${round(Math.cos(angle) * r)} ${round(Math.sin(angle) * r)}`);
    }

    return `M${points.join(' L')} Z`;
}

/**
 * `"255 209 128"` (the skin's CSS custom property format) to `#ffd180`. canvas-confetti only
 * accepts hex colours. Returns `null` for anything that is not three 0–255 channels.
 */
export function rgbChannelsToHex(channels: string): string | null {
    const parts = channels.trim().split(/[\s,]+/);
    if (parts.length !== 3) return null;
    const values = parts.map(Number);
    if (values.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) return null;
    return `#${values.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}
