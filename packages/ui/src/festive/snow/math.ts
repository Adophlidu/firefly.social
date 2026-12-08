/** Small pure helpers of the festive snow engine (kept apart so they can be unit tested). */

/** Deterministic PRNG (Park–Miller): the same seed gives the same field, so a still frame is stable. */
export function createRandom(seed: number) {
    let state = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    return function random() {
        state = (state * 16807) % 2147483647;
        return (state - 1) / 2147483646;
    };
}

function hash(n: number) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * Smooth 1D value noise in [-1, 1]: random values at integer points, eased between them. Two octaves
 * of it drive the wind, so the whole field sways like air, not like a sine wave.
 */
export function valueNoise(x: number) {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
}

export function clamp(value: number, min: number, max: number) {
    return value < min ? min : value > max ? max : value;
}

/** Frame delta in seconds, clamped so a resumed background tab does not teleport the flakes. */
export function clampFrameDelta(deltaMs: number) {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return 0;
    return Math.min(deltaMs, 1000 / 30) / 1000;
}

/** Moves `current` toward `target` with a time constant of `tau` seconds (frame-rate independent). */
export function approach(current: number, target: number, dt: number, tau: number) {
    if (tau <= 0) return target;
    return target + (current - target) * Math.exp(-dt / tau);
}

export interface ReadingSpan {
    left: number;
    right: number;
}

/**
 * Alpha multiplier for a flake at `x`: 1 in the side margins, `inside` over the reading column,
 * with a soft `edge`-wide ramp between, so flakes dim as they drift behind text instead of cutting.
 */
export function readingColumnFactor(x: number, span: ReadingSpan | null, inside: number, edge = 64) {
    if (!span || span.right <= span.left) return 1;
    const distance = Math.min(x - span.left, span.right - x);
    if (distance <= 0) return 1;
    if (distance >= edge) return inside;
    const t = distance / edge;
    const eased = t * t * (3 - 2 * t);
    return 1 + (inside - 1) * eased;
}

/** Envelope of a blizzard over time: 0 → 1 over `ramp` s, hold, back to 0 over `settle` s. */
export function blizzardEnvelope(elapsed: number, hold: number, ramp = 0.9, settle = 2.4) {
    if (elapsed <= 0) return 0;
    if (elapsed < ramp) {
        const t = elapsed / ramp;
        return t * t * (3 - 2 * t);
    }
    if (elapsed < ramp + hold) return 1;
    const t = (elapsed - ramp - hold) / settle;
    if (t >= 1) return 0;
    const u = 1 - t;
    return u * u * (3 - 2 * u);
}

/** Parses a `--xmas-*` channel triple ("236 244 255" or "236, 244, 255"); null when unusable. */
export function parseRgbChannels(value: string | null | undefined): [number, number, number] | null {
    if (!value) return null;
    const parts = value
        .trim()
        .split(/[\s,/]+/)
        .filter(Boolean)
        .slice(0, 3)
        .map(Number);
    if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null;
    return [clamp(parts[0], 0, 255), clamp(parts[1], 0, 255), clamp(parts[2], 0, 255)];
}

/** Mixes two RGB triples; `t` = 0 gives `a`. */
export function mixRgb(a: [number, number, number], b: [number, number, number], t: number): [number, number, number] {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
