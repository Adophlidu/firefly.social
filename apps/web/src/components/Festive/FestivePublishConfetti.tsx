'use client';

import type confetti from 'canvas-confetti';
import { memo, useEffect } from 'react';

import { rgbChannelsToHex, snowCrystalPath, starPath } from '#/helpers/festiveBurst.js';
import { FESTIVE_POST_PUBLISHED_EVENT } from '#/helpers/festiveEvents.js';

type Fire = ReturnType<typeof confetti.create>;

// Fallback channels match packages/design/styles/festive.css (dark values: the confetti flies over
// the page in both themes and these read on white and on night blue alike).
const PALETTE: Array<[name: string, fallback: string]> = [
    ['--xmas-gold', '255 209 128'],
    ['--xmas-ember', '255 160 84'],
    ['--xmas-cranberry', '232 82 96'],
    ['--xmas-pine', '74 168 128'],
    ['--xmas-frost', '190 226 255'],
];

function readColors() {
    const style = getComputedStyle(document.documentElement);
    return PALETTE.map(([name, fallback]) => {
        const value = style.getPropertyValue(name).trim();
        return rgbChannelsToHex(value) ?? rgbChannelsToHex(fallback);
    }).filter((value): value is string => !!value);
}

/**
 * "Gift opens": when a post is published, one restrained shot of snow crystals, stars and gold
 * embers rises from the bottom centre and settles. canvas-confetti is loaded on the first publish,
 * draws on its own canvas (z-index 60, same reasoning as FestiveBurstLayer) and skips itself under
 * prefers-reduced-motion.
 */
export const FestivePublishConfetti = memo(function FestivePublishConfetti() {
    useEffect(() => {
        let fire: Fire | null = null;
        let shapes: confetti.Shape[] | null = null;
        let disposed = false;

        const onPublished = async () => {
            try {
                if (document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
                if (!fire) {
                    const mod = await import('canvas-confetti');
                    if (disposed) return;
                    fire = mod.default.create(undefined, {
                        resize: true,
                        useWorker: false,
                        disableForReducedMotion: true,
                    });
                    shapes = [
                        mod.default.shapeFromPath({ path: snowCrystalPath(10) }),
                        mod.default.shapeFromPath({ path: starPath(10) }),
                    ];
                }
                if (!fire || !shapes) return;
                const colors = readColors();
                const [crystal, star] = shapes;
                const base: confetti.Options = {
                    origin: { x: 0.5, y: 1.02 },
                    angle: 90,
                    zIndex: 60,
                    gravity: 0.75,
                    ticks: 240,
                    disableForReducedMotion: true,
                };
                void fire({
                    ...base,
                    particleCount: 26,
                    spread: 62,
                    startVelocity: 52,
                    scalar: 1.15,
                    shapes: [crystal, star],
                    colors,
                    drift: 0,
                });
                // Small round embers, flat so they glint instead of tumbling like paper.
                void fire({
                    ...base,
                    particleCount: 18,
                    spread: 80,
                    startVelocity: 44,
                    scalar: 0.55,
                    shapes: ['circle'],
                    colors: colors.slice(0, 2),
                    flat: true,
                });
            } catch {
                // Decoration only.
            }
        };

        const listener = () => void onPublished();
        window.addEventListener(FESTIVE_POST_PUBLISHED_EVENT, listener);
        return () => {
            disposed = true;
            window.removeEventListener(FESTIVE_POST_PUBLISHED_EVENT, listener);
            fire?.reset();
        };
    }, []);

    return null;
});
