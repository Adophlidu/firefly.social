'use client';

import { memo, useEffect, useRef } from 'react';

import {
    BURST_DURATION_MS,
    BURST_MAX_CONCURRENT,
    type BurstParticle,
    createBurstParticles,
    particleAt,
} from '#/helpers/festiveBurst.js';
import { FESTIVE_LIKE_EVENT, type FestiveLikeDetail } from '#/helpers/festiveEvents.js';

interface Burst {
    x: number;
    y: number;
    size: number;
    startedAt: number;
    particles: BurstParticle[];
    reduced: boolean;
}

interface Palette {
    crystal: string;
    gold: string;
    ember: string;
}

// Channel fallbacks match packages/design/styles/festive.css in case its tokens are missing.
function readPalette(): Palette {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    // Same rule as festive.css: an explicit theme class wins, otherwise the OS preference.
    const dark =
        root.classList.contains('dark') ||
        (!root.classList.contains('light') && window.matchMedia('(prefers-color-scheme: dark)').matches);
    return {
        // White crystals vanish on the light theme's frost-white page; they take the frost blue there.
        crystal: dark ? read('--xmas-snow', '236 244 255') : read('--xmas-frost', '120 170 215'),
        gold: read('--xmas-gold', dark ? '255 209 128' : '214 150 46'),
        ember: read('--xmas-ember', dark ? '255 160 84' : '224 122 60'),
    };
}

function rgba(channels: string, alpha: number) {
    return `rgb(${channels} / ${alpha.toFixed(3)})`;
}

function drawCrystal(ctx: CanvasRenderingContext2D, size: number) {
    ctx.beginPath();

    for (let arm = 0; arm < 6; arm += 1) {
        const angle = (arm * Math.PI) / 3;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        ctx.moveTo(0, 0);
        ctx.lineTo(cos * size, sin * size);
        // One pair of twigs at 60% of the arm: enough to read as a crystal at 8–10px.
        const bx = cos * size * 0.6;
        const by = sin * size * 0.6;
        for (const side of [-1, 1]) {
            const twig = angle + side * (Math.PI / 3);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + Math.cos(twig) * size * 0.32, by + Math.sin(twig) * size * 0.32);
        }
    }

    ctx.stroke();
}

/**
 * The like burst: one fixed, full-viewport canvas that draws only while a burst is alive, then
 * stops its rAF loop. Fed by `FESTIVE_LIKE_EVENT` with the heart icon's viewport centre.
 *
 * z-index 60: FestiveRoot renders outside the app's `relative z-10` wrapper, so this has to clear
 * the docked panels (z-39) and the open wallet (z-50) for a like inside them to show its burst.
 * The canvas is `pointer-events: none` and sits over the icon for under a second.
 */
export const FestiveBurstLayer = memo(function FestiveBurstLayer() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const bursts: Burst[] = [];
        let frame = 0;
        let currentPalette: Palette | null = null;
        let ratio = 1;
        // Sized on the first burst, not on mount: a session that never likes never allocates the bitmap.
        let sized = false;

        const resize = () => {
            sized = true;
            ratio = Math.min(2, window.devicePixelRatio || 1);
            canvas.width = Math.round(window.innerWidth * ratio);
            canvas.height = Math.round(window.innerHeight * ratio);
            // innerWidth/innerHeight, not 100vw/100vh: event coordinates are in this same viewport.
            canvas.style.width = `${window.innerWidth}px`;
            canvas.style.height = `${window.innerHeight}px`;
        };

        const stop = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            bursts.length = 0;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        };

        const draw = (now: number) => {
            frame = 0;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            const palette = currentPalette;
            if (document.hidden || document.documentElement.hasAttribute('data-hidden') || !palette) {
                bursts.length = 0;
                return;
            }
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

            for (let index = bursts.length - 1; index >= 0; index -= 1) {
                const burst = bursts[index];
                const elapsed = now - burst.startedAt;
                const duration = burst.reduced ? 420 : BURST_DURATION_MS;
                if (elapsed >= duration) {
                    bursts.splice(index, 1);
                    continue;
                }
                const progress = Math.max(0, elapsed / duration);

                // Ring: a soft gold halo that swells off the icon. Under reduced motion it stays put
                // and only fades, a single brief glow.
                const ringRadius = burst.reduced ? burst.size * 0.8 : burst.size * (0.55 + progress * 0.9);
                const ringAlpha = (1 - progress) * (burst.reduced ? 0.45 : 0.6);
                const glow = ctx.createRadialGradient(burst.x, burst.y, 0, burst.x, burst.y, ringRadius * 1.4);
                glow.addColorStop(0, rgba(palette.gold, ringAlpha * 0.35));
                glow.addColorStop(1, rgba(palette.gold, 0));
                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(burst.x, burst.y, ringRadius * 1.4, 0, Math.PI * 2);
                ctx.fill();
                if (!burst.reduced) {
                    ctx.strokeStyle = rgba(palette.gold, ringAlpha);
                    ctx.lineWidth = 1.5 * (1 - progress) + 0.5;
                    ctx.beginPath();
                    ctx.arc(burst.x, burst.y, ringRadius, 0, Math.PI * 2);
                    ctx.stroke();
                }

                if (burst.reduced) continue;

                for (const particle of burst.particles) {
                    const state = particleAt(particle, elapsed);
                    if (state.alpha <= 0.01) continue;
                    ctx.save();
                    ctx.translate(burst.x + state.x, burst.y + state.y);
                    ctx.rotate(state.rotation);
                    ctx.scale(state.scale, state.scale);
                    if (particle.kind === 'crystal') {
                        ctx.strokeStyle = rgba(palette.crystal, state.alpha);
                        ctx.lineWidth = 1.1;
                        ctx.lineCap = 'round';
                        drawCrystal(ctx, particle.size);
                    } else {
                        const ember = ctx.createRadialGradient(0, 0, 0, 0, 0, particle.size * 2.6);
                        ember.addColorStop(0, rgba(palette.gold, state.alpha));
                        ember.addColorStop(0.35, rgba(palette.ember, state.alpha * 0.7));
                        ember.addColorStop(1, rgba(palette.ember, 0));
                        ctx.fillStyle = ember;
                        ctx.beginPath();
                        ctx.arc(0, 0, particle.size * 2.6, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.restore();
                }
            }

            if (bursts.length) frame = requestAnimationFrame(draw);
        };

        const onLike = (event: Event) => {
            try {
                const detail = (event as CustomEvent<FestiveLikeDetail>).detail;
                if (!detail || !Number.isFinite(detail.x) || !Number.isFinite(detail.y) || document.hidden) return;
                if (!sized) resize();
                currentPalette = readPalette();
                const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                if (bursts.length >= BURST_MAX_CONCURRENT) bursts.shift();
                bursts.push({
                    x: detail.x,
                    y: detail.y,
                    size: Math.max(16, Math.min(40, detail.size || 28)),
                    startedAt: performance.now(),
                    particles: reduced ? [] : createBurstParticles(),
                    reduced,
                });
                if (!frame) frame = requestAnimationFrame(draw);
            } catch {
                // Decoration only.
            }
        };

        window.addEventListener(FESTIVE_LIKE_EVENT, onLike);
        const onResize = () => {
            if (sized) resize();
        };
        window.addEventListener('resize', onResize, { passive: true });
        document.addEventListener('visibilitychange', stop);
        return () => {
            stop();
            window.removeEventListener(FESTIVE_LIKE_EVENT, onLike);
            window.removeEventListener('resize', onResize);
            document.removeEventListener('visibilitychange', stop);
        };
    }, []);

    return <canvas ref={canvasRef} aria-hidden className="festive-burst-layer" />;
});
