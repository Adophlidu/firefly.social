import {
    BLIZZARD_DENSITY,
    computeSnowBudget,
    isLowPowerDevice,
    type SnowBudget,
    type SnowIntensity,
    type SnowTheme,
} from '#/festive/snow/budget.js';
import {
    approach,
    blizzardEnvelope,
    clamp,
    clampFrameDelta,
    createRandom,
    readingColumnFactor,
    type ReadingSpan,
    valueNoise,
} from '#/festive/snow/math.js';
import { createSnowSprites, readSnowPalette, type SnowSprites } from '#/festive/snow/sprites.js';

/**
 * Hand-written canvas 2D snowfall with three parallax layers and a few warm firefly lights.
 *
 * Two canvases: `back` (far + mid flakes and the motes) sits behind the app content, `front` (the
 * sparse, large near flakes) in front of it. The loop only blits cached sprites (sprites.ts), keeps
 * no per-frame allocation, steps on a clamped delta and stops whenever nobody can see it.
 */

type LayerName = 'far' | 'mid' | 'near';

interface LayerSpec {
    /** Draw radius of the sprite in CSS px (the visible core is about half of it). */
    radius: [number, number];
    /** Fall speed in px/s. */
    speed: [number, number];
    alpha: Record<SnowTheme, [number, number]>;
    sway: [number, number];
    /** How strongly wind and gusts move this layer (depth: far moves least). */
    wind: number;
    /** How far the layer shifts against a scroll, as a fraction of the scroll distance. */
    scroll: number;
}

const LAYERS: Record<LayerName, LayerSpec> = {
    far: {
        radius: [1.5, 2.8],
        speed: [13, 22],
        alpha: { dark: [0.32, 0.55], light: [0.4, 0.62] },
        sway: [3, 8],
        wind: 0.35,
        scroll: 0.04,
    },
    mid: {
        radius: [3, 5.2],
        speed: [24, 40],
        alpha: { dark: [0.5, 0.78], light: [0.52, 0.75] },
        sway: [7, 16],
        wind: 0.65,
        scroll: 0.07,
    },
    // In front of the content: few, soft and faint, so text stays readable through them.
    near: {
        radius: [8, 15],
        speed: [38, 62],
        alpha: { dark: [0.24, 0.4], light: [0.26, 0.38] },
        sway: [12, 26],
        wind: 1,
        scroll: 0.14,
    },
};

/** Alpha over the reading column (back canvas / front canvas). Margins keep full alpha. */
const COLUMN_ALPHA = { back: { dark: 0.5, light: 0.42 }, front: 0.6 } as const;

/** Share of near flakes drawn as six-arm crystals, and their hard cap. */
const CRYSTAL_SHARE = 0.25;
const CRYSTAL_MAX = 4;

/** Height of the band under the top edge where dark-theme flakes pick up the warm lights. */
const WARM_BAND = 0.24;

const POINTER_RADIUS = 110;
const POINTER_FORCE = 520;

/** Skip frames that come faster than ~66 Hz: on 120 Hz screens that halves the cost for no visible gain. */
const MIN_FRAME_MS = 15;

interface Flake {
    x: number;
    y: number;
    radius: number;
    speed: number;
    alpha: number;
    sway: number;
    swayFreq: number;
    phase: number;
    crystal: boolean;
    rotation: number;
    spin: number;
    /** Pointer push velocity, decays to zero. */
    vx: number;
    vy: number;
    /** 0 → 1 presence, eased so a flake never pops in or out when the density changes. */
    fade: number;
}

interface Mote {
    anchorX: number;
    anchorY: number;
    x: number;
    y: number;
    radius: number;
    rangeX: number;
    rangeY: number;
    freqX: number;
    freqY: number;
    phase: number;
    period: number;
    rise: number;
    delay: number;
    fade: number;
}

export interface SnowEngineOptions {
    theme: SnowTheme;
    intensity: SnowIntensity;
    motes: boolean;
    reducedMotion: boolean;
    /** Horizontal span of the reading column in viewport px, or null when there is none. */
    getReadingSpan?: () => ReadingSpan | null;
}

export class SnowEngine {
    private readonly back: HTMLCanvasElement;
    private readonly front: HTMLCanvasElement;
    private readonly backContext: CanvasRenderingContext2D | null;
    private readonly frontContext: CanvasRenderingContext2D | null;
    private readonly random = createRandom(0x5eed_f1e5);

    private options: SnowEngineOptions;
    private sprites: SnowSprites | null = null;
    private budget: SnowBudget = { far: 0, mid: 0, near: 0, motes: 0 };
    private readonly flakes: Record<LayerName, Flake[]> = { far: [], mid: [], near: [] };
    private motes: Mote[] = [];

    private width = 0;
    private height = 0;
    private backRatio = 1;
    private frontRatio = 1;

    private frame = 0;
    private lastFrame = 0;
    private time = 0;
    private running = false;
    private destroyed = false;
    private frontClear = true;

    private wind = 0;
    private gust = 0;
    private lift = 0;
    private pendingScroll = 0;
    private scrollDebt = 0;
    private gustTarget = 0;
    private liftTarget = 0;
    private lastScrollY = 0;

    private blizzardAt = -1;
    private blizzardHold = 0;
    private blizzard = 0;

    private pointerX = -1e4;
    private pointerY = -1e4;

    private readingSpan: ReadingSpan | null = null;
    private readingSpanAge = Infinity;

    constructor(back: HTMLCanvasElement, front: HTMLCanvasElement, options: SnowEngineOptions) {
        this.back = back;
        this.front = front;
        this.backContext = back.getContext('2d');
        this.frontContext = front.getContext('2d');
        this.options = options;
        this.lastScrollY = typeof window === 'undefined' ? 0 : window.scrollY;
        this.sprites = createSnowSprites(options.theme, readSnowPalette(options.theme));
    }

    // ---- public API ---------------------------------------------------------------------------

    resize(width: number, height: number) {
        if (this.destroyed) return;
        const ratio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
        // The far/mid flakes are soft dots: 1.5x is indistinguishable from 2x and saves fill rate.
        const backRatio = Math.min(ratio, 1.5);
        const frontRatio = Math.min(ratio, 2);
        const previousWidth = this.width;
        const previousHeight = this.height;
        this.width = Math.max(1, Math.round(width));
        this.height = Math.max(1, Math.round(height));
        this.backRatio = backRatio;
        this.frontRatio = frontRatio;
        this.back.width = Math.round(this.width * backRatio);
        this.back.height = Math.round(this.height * backRatio);
        this.front.width = Math.round(this.width * frontRatio);
        this.front.height = Math.round(this.height * frontRatio);
        this.frontClear = true;
        this.readingSpanAge = Infinity;

        // Keep the field where it was, in proportion, so a resize does not reshuffle the snow.
        if (previousWidth && previousHeight) {
            const sx = this.width / previousWidth;
            const sy = this.height / previousHeight;
            for (const layer of Object.values(this.flakes)) {
                for (const flake of layer) {
                    flake.x *= sx;
                    flake.y *= sy;
                }
            }

            for (const mote of this.motes) {
                mote.anchorX *= sx;
                mote.anchorY *= sy;
            }
        }
        this.updateBudget();
        if (!this.running) this.drawStill();
    }

    update(options: Partial<SnowEngineOptions>) {
        if (this.destroyed) return;
        const previous = this.options;
        this.options = { ...previous, ...options };
        if (options.theme && options.theme !== previous.theme) {
            this.sprites = createSnowSprites(this.options.theme, readSnowPalette(this.options.theme));
            this.restyleFlakes();
        }
        if (this.options.intensity !== 'full') this.blizzardAt = -1;
        this.updateBudget();
        if (this.shouldAnimate()) this.start();
        else {
            this.stop();
            this.drawStill();
        }
    }

    /** Starts the loop if motion is allowed and the page is visible; otherwise paints a still frame. */
    start() {
        if (this.destroyed || this.running) return;
        if (!this.shouldAnimate()) {
            this.drawStill();
            return;
        }
        this.running = true;
        this.lastFrame = 0;
        this.lastScrollY = window.scrollY;
        this.pendingScroll = 0;
        this.scrollDebt = 0;
        this.frame = requestAnimationFrame(this.tick);
    }

    stop() {
        this.running = false;
        if (this.frame) cancelAnimationFrame(this.frame);
        this.frame = 0;
    }

    destroy() {
        this.stop();
        this.destroyed = true;
        this.flakes.far.length = 0;
        this.flakes.mid.length = 0;
        this.flakes.near.length = 0;
        this.motes.length = 0;
        this.sprites = null;
        // Release the backing stores right away instead of waiting for GC.
        this.back.width = 0;
        this.back.height = 0;
        this.front.width = 0;
        this.front.height = 0;
    }

    triggerBlizzard(holdMs: number) {
        if (this.destroyed || !this.running || this.options.intensity !== 'full') return;
        // Re-triggering mid-storm extends the hold instead of restarting the ramp.
        if (this.blizzardAt >= 0 && this.blizzard > 0.5) {
            const elapsed = this.time - this.blizzardAt;
            this.blizzardHold = Math.max(this.blizzardHold, elapsed - 0.9 + holdMs / 1000);
            return;
        }
        this.blizzardAt = this.time;
        this.blizzardHold = holdMs / 1000;
    }

    onScroll() {
        if (!this.running) return;
        const y = window.scrollY;
        this.pendingScroll += y - this.lastScrollY;
        this.lastScrollY = y;
    }

    onPointer(x: number, y: number) {
        this.pointerX = x;
        this.pointerY = y;
    }

    onPointerLeave() {
        this.pointerX = -1e4;
        this.pointerY = -1e4;
    }

    // ---- internals ----------------------------------------------------------------------------

    private shouldAnimate() {
        if (this.options.reducedMotion || this.options.intensity === 'still') return false;
        if (typeof document === 'undefined') return false;
        return !document.hidden && !document.documentElement.hasAttribute('data-hidden');
    }

    private updateBudget() {
        const nav = typeof navigator === 'undefined' ? undefined : navigator;
        this.budget = computeSnowBudget({
            width: this.width,
            height: this.height,
            theme: this.options.theme,
            // Reduced motion keeps the route's restraint: a still frame on festive routes, the calm
            // budget (nothing in front of the content) on trading routes.
            intensity:
                this.options.reducedMotion && this.options.intensity === 'full' ? 'still' : this.options.intensity,
            lowPower: isLowPowerDevice(nav),
        });
        if (!this.options.motes) this.budget.motes = 0;

        // Pools hold enough flakes for a blizzard; the active count decides how many are shown.
        const storm = this.options.intensity === 'full' && !this.options.reducedMotion ? BLIZZARD_DENSITY : 1;
        this.fillPool('far', Math.ceil(this.budget.far * storm), this.budget.far);
        this.fillPool('mid', Math.ceil(this.budget.mid * storm), this.budget.mid);
        this.fillPool('near', Math.ceil(this.budget.near * Math.min(storm, 1.5)), this.budget.near);

        while (this.motes.length < this.budget.motes) this.motes.push(this.createMote(this.motes.length));
    }

    private fillPool(name: LayerName, size: number, shown: number) {
        const pool = this.flakes[name];
        // Before the first frame the shown flakes start present (the layer fades in as a whole with
        // CSS); later additions and the blizzard reserve start at 0 and fade in when called on.
        while (pool.length < size) pool.push(this.createFlake(name, this.time === 0 && pool.length < shown));

        // Never shrink below what is still fading out; trim only flakes that are fully gone.
        while (pool.length > size && pool[pool.length - 1].fade === 0) pool.pop();
    }

    private range([min, max]: [number, number]) {
        return min + (max - min) * this.random();
    }

    private createFlake(name: LayerName, present: boolean): Flake {
        const spec = LAYERS[name];
        const crystalCount = this.flakes.near.reduce((count, flake) => count + (flake.crystal ? 1 : 0), 0);
        const crystal = name === 'near' && crystalCount < CRYSTAL_MAX && this.random() < CRYSTAL_SHARE;
        const radius = this.range(spec.radius) * (crystal ? 1.35 : 1);
        return {
            x: this.random() * this.width,
            y: this.random() * this.height,
            radius,
            speed: this.range(spec.speed) * (crystal ? 0.8 : 1),
            alpha: this.range(spec.alpha[this.options.theme]),
            sway: this.range(spec.sway),
            swayFreq: 0.25 + this.random() * 0.45,
            phase: this.random() * Math.PI * 2,
            crystal,
            rotation: this.random() * Math.PI * 2,
            spin: (this.random() < 0.5 ? -1 : 1) * (0.08 + this.random() * 0.25),
            vx: 0,
            vy: 0,
            fade: present ? 1 : 0,
        };
    }

    private restyleFlakes() {
        for (const name of ['far', 'mid', 'near'] as const) {
            const spec = LAYERS[name];
            for (const flake of this.flakes[name]) flake.alpha = this.range(spec.alpha[this.options.theme]);
        }
    }

    private createMote(index: number): Mote {
        // Anchors favour the upper two thirds, where the "string lights" hang.
        const anchorX = this.random() * this.width;
        const anchorY = (0.08 + this.random() * 0.62) * this.height;
        return {
            anchorX,
            anchorY,
            x: anchorX,
            y: anchorY,
            radius: 7 + this.random() * 6,
            rangeX: 18 + this.random() * 30,
            rangeY: 10 + this.random() * 18,
            freqX: 0.05 + this.random() * 0.06,
            freqY: 0.07 + this.random() * 0.07,
            phase: this.random() * Math.PI * 2,
            period: 5 + this.random() * 4,
            rise: 2 + this.random() * 3,
            // Staggered entrance, like the chat sparks: the lights come on one by one.
            delay: 1.6 + index * 1.3,
            fade: 0,
        };
    }

    private tick = (now: number) => {
        if (!this.running) return;
        this.frame = requestAnimationFrame(this.tick);
        if (this.lastFrame && now - this.lastFrame < MIN_FRAME_MS) return;
        const dt = this.lastFrame ? clampFrameDelta(now - this.lastFrame) : 1 / 60;
        this.lastFrame = now;
        this.step(dt);
        this.draw();
    };

    private step(dt: number) {
        this.time += dt;
        const t = this.time;

        if (this.blizzardAt >= 0) {
            this.blizzard = blizzardEnvelope(t - this.blizzardAt, this.blizzardHold);
            if (this.blizzard === 0 && t - this.blizzardAt > 1) this.blizzardAt = -1;
        } else this.blizzard = 0;
        const storm = this.blizzard;

        // Wind: two octaves of slow noise, so the whole field leans and eases like air.
        const breeze = 5 + 16 * valueNoise(t * 0.06) + 6 * valueNoise(t * 0.23 + 17);
        this.wind = breeze + storm * (70 + 30 * valueNoise(t * 0.5 + 3));

        // Scroll: the field drifts against the page (depth) and a soft gust leans it sideways and up.
        // Nothing here follows the scroll position directly. Scroll arrives in steps (wheel notches,
        // and this loop runs at ~60 Hz under a faster display), so moving the flakes by each raw
        // delta, or adding each delta straight to their velocity, made the whole field twitch with
        // every notch. The deltas feed two reservoirs instead, and the flakes ease towards them.
        const scroll = clamp(this.pendingScroll, -400, 400);
        this.pendingScroll = 0;
        if (scroll) {
            const direction = this.wind >= 0 ? 1 : -1;
            this.scrollDebt = clamp(this.scrollDebt + scroll, -600, 600);
            this.gustTarget = clamp(this.gustTarget + Math.abs(scroll) * 0.45 * direction, -80, 80);
            this.liftTarget = clamp(this.liftTarget + Math.abs(scroll) * 0.18, 0, 36);
        }
        // The parallax shift is paid out over ~0.25 s; the gust swells over ~0.3 s and dies in ~0.7 s.
        const paid = this.scrollDebt * (1 - Math.exp(-dt / 0.25));
        this.scrollDebt -= paid;
        this.gustTarget = approach(this.gustTarget, 0, dt, 0.7);
        this.liftTarget = approach(this.liftTarget, 0, dt, 0.6);
        this.gust = approach(this.gust, this.gustTarget, dt, 0.3);
        this.lift = approach(this.lift, this.liftTarget, dt, 0.3);

        const fallBoost = 1 + storm * 1.1;
        this.refreshReadingSpan(dt);

        for (const name of ['far', 'mid', 'near'] as const) {
            const spec = LAYERS[name];
            const pool = this.flakes[name];
            const base = this.budget[name];
            const active = base * (1 + (name === 'near' ? 0.5 : BLIZZARD_DENSITY - 1) * storm);
            const windX = (this.wind + this.gust) * spec.wind;
            const lift = this.lift * spec.wind;
            const shift = paid * spec.scroll;
            const pointer = name === 'near';

            for (let i = 0; i < pool.length; i += 1) {
                const flake = pool[i];
                const target = i < active ? 1 : 0;
                if (target === 0 && flake.fade === 0) continue;
                flake.fade = target ? Math.min(1, flake.fade + dt / 0.8) : Math.max(0, flake.fade - dt / 0.6);

                if (pointer) this.pushFromPointer(flake, dt);
                flake.x += (windX + flake.vx) * dt + Math.cos(t * flake.swayFreq + flake.phase) * flake.sway * dt;
                flake.y += (flake.speed * fallBoost - lift + flake.vy) * dt - shift;
                flake.rotation += flake.spin * dt * (1 + storm);

                const margin = flake.radius * 2;
                if (flake.y > this.height + margin) this.respawn(flake, 'top');
                else if (flake.y < -margin * 3) this.respawn(flake, 'bottom');
                if (flake.x > this.width + margin) flake.x -= this.width + margin * 2;
                else if (flake.x < -margin) flake.x += this.width + margin * 2;
            }
        }

        for (let i = 0; i < this.motes.length; i += 1) {
            const mote = this.motes[i];
            const target = i < this.budget.motes && t > mote.delay ? 1 : 0;
            mote.fade = target ? Math.min(1, mote.fade + dt / 2.2) : Math.max(0, mote.fade - dt / 1.2);
            mote.anchorY -= mote.rise * dt + paid * 0.06;
            mote.anchorX += (this.wind + this.gust) * 0.12 * dt;
            if (mote.anchorY < -40) mote.anchorY = this.height + 40;
            else if (mote.anchorY > this.height + 60) mote.anchorY = -30;
            if (mote.anchorX > this.width + 40) mote.anchorX = -40;
            else if (mote.anchorX < -40) mote.anchorX = this.width + 40;
            mote.x = mote.anchorX + Math.sin(t * mote.freqX * Math.PI * 2 + mote.phase) * mote.rangeX;
            mote.y = mote.anchorY + Math.sin(t * mote.freqY * Math.PI * 2 + mote.phase * 1.7) * mote.rangeY;
        }
    }

    private respawn(flake: Flake, from: 'top' | 'bottom') {
        flake.x = this.random() * this.width;
        flake.y = from === 'top' ? -flake.radius * 2 : this.height + flake.radius * 2;
        flake.vx = 0;
        flake.vy = 0;
    }

    private pushFromPointer(flake: Flake, dt: number) {
        const dx = flake.x - this.pointerX;
        const dy = flake.y - this.pointerY;
        const distance = Math.hypot(dx, dy);
        if (distance > 0.5 && distance < POINTER_RADIUS) {
            const strength = (1 - distance / POINTER_RADIUS) ** 2 * POINTER_FORCE * dt;
            flake.vx += (dx / distance) * strength;
            flake.vy += (dy / distance) * strength;
        }
        flake.vx = approach(flake.vx, 0, dt, 0.7);
        flake.vy = approach(flake.vy, 0, dt, 0.7);
    }

    private refreshReadingSpan(dt: number) {
        // getBoundingClientRect once a second at most: the column only moves on resize/route change.
        this.readingSpanAge += dt;
        if (this.readingSpanAge >= 1) {
            this.readingSpanAge = 0;
            this.readingSpan = this.options.getReadingSpan?.() ?? null;
        }
        return this.readingSpan;
    }

    private drawStill() {
        if (this.destroyed || !this.width) return;

        // A composed frame: every allowed flake fully present, motes lit, no motion.
        for (const name of ['far', 'mid', 'near'] as const) {
            this.flakes[name].forEach((flake, index) => {
                flake.fade = index < this.budget[name] ? 1 : 0;
            });
        }

        this.motes.forEach((mote, index) => {
            mote.fade = index < this.budget.motes ? 1 : 0;
            mote.x = mote.anchorX;
            mote.y = mote.anchorY;
        });
        this.readingSpanAge = Infinity;
        this.refreshReadingSpan(0);
        this.frontClear = true;
        this.draw();
    }

    private draw() {
        const sprites = this.sprites;
        if (!sprites) return;
        const theme = this.options.theme;
        const span = this.readingSpan;

        const back = this.backContext;
        if (back) {
            back.setTransform(this.backRatio, 0, 0, this.backRatio, 0, 0);
            back.clearRect(0, 0, this.width, this.height);
            const inside = COLUMN_ALPHA.back[theme];
            const warmBand = this.height * WARM_BAND;

            for (const name of ['far', 'mid'] as const) {
                const snap = name === 'far';
                for (const flake of this.flakes[name]) {
                    if (flake.fade === 0) continue;
                    const alpha = flake.alpha * flake.fade * readingColumnFactor(flake.x, span, inside);
                    if (alpha < 0.01) continue;
                    // The far layer snaps to whole pixels: cheaper blits and no sub-pixel shimmer.
                    const x = snap ? Math.round(flake.x) : flake.x;
                    const y = snap ? Math.round(flake.y) : flake.y;
                    const size = flake.radius * 2;
                    const warmth = theme === 'dark' && y < warmBand ? (1 - Math.max(0, y) / warmBand) ** 2 * 0.7 : 0;
                    if (warmth > 0.02) {
                        back.globalAlpha = alpha * (1 - warmth);
                        back.drawImage(sprites.dot, x - flake.radius, y - flake.radius, size, size);
                        back.globalAlpha = alpha * warmth;
                        back.drawImage(sprites.dotWarm, x - flake.radius, y - flake.radius, size, size);
                    } else {
                        back.globalAlpha = alpha;
                        back.drawImage(sprites.dot, x - flake.radius, y - flake.radius, size, size);
                    }
                }
            }

            if (this.motes.length) {
                // Additive light on the polar night; plain blending on the snow day (additive gold
                // on white would just clip to white).
                back.globalCompositeOperation = theme === 'dark' ? 'lighter' : 'source-over';
                const peak = theme === 'dark' ? 0.85 : 0.5;
                for (const mote of this.motes) {
                    if (mote.fade === 0) continue;
                    const pulse = 0.55 + 0.45 * Math.sin((this.time / mote.period) * Math.PI * 2 + mote.phase);
                    const alpha =
                        peak * mote.fade * pulse * readingColumnFactor(mote.x, span, Math.min(1, inside + 0.15));
                    if (alpha < 0.01) continue;
                    const radius = mote.radius * (0.9 + pulse * 0.2);
                    back.globalAlpha = alpha;
                    back.drawImage(sprites.mote, mote.x - radius, mote.y - radius, radius * 2, radius * 2);
                }

                back.globalCompositeOperation = 'source-over';
            }
            back.globalAlpha = 1;
        }

        const front = this.frontContext;
        if (front) {
            const near = this.flakes.near;
            const visible = near.some((flake) => flake.fade > 0);
            if (!visible && this.frontClear) return;
            const ratio = this.frontRatio;
            front.setTransform(ratio, 0, 0, ratio, 0, 0);
            front.clearRect(0, 0, this.width, this.height);
            this.frontClear = !visible;

            for (const flake of near) {
                if (flake.fade === 0) continue;
                const alpha = flake.alpha * flake.fade * readingColumnFactor(flake.x, span, COLUMN_ALPHA.front);
                if (alpha < 0.01) continue;
                front.globalAlpha = alpha;
                const size = flake.radius * 2;
                if (flake.crystal) {
                    const cos = Math.cos(flake.rotation) * ratio;
                    const sin = Math.sin(flake.rotation) * ratio;
                    front.setTransform(cos, sin, -sin, cos, flake.x * ratio, flake.y * ratio);
                    front.drawImage(sprites.crystal, -flake.radius, -flake.radius, size, size);
                    front.setTransform(ratio, 0, 0, ratio, 0, 0);
                } else {
                    front.drawImage(sprites.bokeh, flake.x - flake.radius, flake.y - flake.radius, size, size);
                }
            }

            front.globalAlpha = 1;
        }
    }
}
