import type { SnowTheme } from '#/festive/snow/budget.js';
import { mixRgb, parseRgbChannels } from '#/festive/snow/math.js';

/**
 * Pre-rendered flake sprites. Every gradient is painted once into a small offscreen canvas per theme;
 * the frame loop only scales and blits them with drawImage, never builds a gradient or a shadow.
 */

type Rgb = [number, number, number];

export interface SnowPalette {
    snow: Rgb;
    frost: Rgb;
    gold: Rgb;
    ember: Rgb;
}

export interface SnowSprites {
    /** Soft round flake of the far and mid layers. */
    dot: HTMLCanvasElement;
    /** The same flake lit by the warm lights near the top edge (dark theme; equals `dot` in light). */
    dotWarm: HTMLCanvasElement;
    /** Large out-of-focus near flake. */
    bokeh: HTMLCanvasElement;
    /** Six-arm crystal for a few near flakes, rotated at draw time. */
    crystal: HTMLCanvasElement;
    /** Warm firefly light. */
    mote: HTMLCanvasElement;
}

// Fallbacks mirror the spec palette, used only if the tokens are missing.
const FALLBACK: Record<SnowTheme, SnowPalette> = {
    dark: { snow: [236, 244, 255], frost: [190, 226, 255], gold: [255, 209, 128], ember: [255, 160, 84] },
    light: { snow: [255, 255, 255], frost: [120, 170, 215], gold: [214, 150, 46], ember: [224, 122, 60] },
};

/** Reads the `--xmas-*` tokens from `<html>` (they change with the theme class). */
export function readSnowPalette(theme: SnowTheme): SnowPalette {
    const fallback = FALLBACK[theme];
    if (typeof document === 'undefined') return fallback;
    const style = getComputedStyle(document.documentElement);
    const read = (name: string, backup: Rgb) => parseRgbChannels(style.getPropertyValue(name)) ?? backup;
    return {
        snow: read('--xmas-snow', fallback.snow),
        frost: read('--xmas-frost', fallback.frost),
        gold: read('--xmas-gold', fallback.gold),
        ember: read('--xmas-ember', fallback.ember),
    };
}

function rgba([r, g, b]: Rgb, alpha: number) {
    return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${alpha})`;
}

function createSpriteCanvas(size: number) {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    return canvas;
}

function radialSprite(size: number, stops: Array<[number, string]>) {
    const canvas = createSpriteCanvas(size);
    const context = canvas.getContext('2d');
    if (!context) return canvas;
    const radius = size / 2;
    const gradient = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
    for (const [offset, color] of stops) gradient.addColorStop(offset, color);

    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return canvas;
}

function crystalSprite(size: number, theme: SnowTheme, palette: SnowPalette) {
    const canvas = createSpriteCanvas(size);
    const context = canvas.getContext('2d');
    if (!context) return canvas;
    const center = size / 2;
    const arm = size * 0.4;
    // Light theme: a cold blue-grey line reads on white; dark theme: luminous snow with a frost halo.
    const deep = mixRgb(palette.frost, [40, 62, 92], 0.35);
    const line = theme === 'dark' ? palette.snow : deep;
    const glow = palette.frost;

    const halo = context.createRadialGradient(center, center, 0, center, center, center);
    halo.addColorStop(0, rgba(glow, theme === 'dark' ? 0.32 : 0.22));
    halo.addColorStop(0.5, rgba(glow, theme === 'dark' ? 0.1 : 0.08));
    halo.addColorStop(1, rgba(glow, 0));
    context.fillStyle = halo;
    context.fillRect(0, 0, size, size);

    const drawArms = (width: number, color: string) => {
        context.save();
        context.translate(center, center);
        context.strokeStyle = color;
        context.lineWidth = width;
        context.lineCap = 'round';

        for (let i = 0; i < 6; i += 1) {
            context.beginPath();
            context.moveTo(0, 0);
            context.lineTo(0, -arm);

            // Two pairs of side branches, the outer pair shorter, like a stellar dendrite.
            for (const [at, length] of [
                [0.42, 0.26],
                [0.7, 0.17],
            ] as const) {
                context.moveTo(0, -arm * at);
                context.lineTo(-arm * length, -arm * (at + length * 0.9));
                context.moveTo(0, -arm * at);
                context.lineTo(arm * length, -arm * (at + length * 0.9));
            }

            context.stroke();
            context.rotate(Math.PI / 3);
        }

        context.restore();
    };

    // A wide faint pass then a crisp pass: a soft glow baked in, so no shadowBlur at draw time.
    drawArms(size * 0.075, rgba(glow, theme === 'dark' ? 0.22 : 0.2));
    drawArms(size * 0.03, rgba(line, theme === 'dark' ? 0.95 : 0.85));
    return canvas;
}

export function createSnowSprites(theme: SnowTheme, palette: SnowPalette): SnowSprites {
    if (theme === 'dark') {
        const dot = radialSprite(64, [
            [0, rgba(palette.snow, 1)],
            [0.22, rgba(palette.snow, 0.9)],
            [0.5, rgba(palette.frost, 0.32)],
            [1, rgba(palette.frost, 0)],
        ]);
        const warm = mixRgb(palette.snow, palette.gold, 0.55);
        const dotWarm = radialSprite(64, [
            [0, rgba(mixRgb(warm, palette.snow, 0.4), 1)],
            [0.22, rgba(warm, 0.9)],
            [0.5, rgba(palette.gold, 0.3)],
            [1, rgba(palette.gold, 0)],
        ]);
        const bokeh = radialSprite(96, [
            [0, rgba(palette.snow, 0.55)],
            [0.55, rgba(palette.snow, 0.46)],
            [0.78, rgba(palette.frost, 0.3)],
            [0.9, rgba(palette.frost, 0.1)],
            [1, rgba(palette.frost, 0)],
        ]);
        return { dot, dotWarm, bokeh, crystal: crystalSprite(96, theme, palette), mote: moteSprite(palette) };
    }

    // Snow day: white flakes vanish on white, so each flake is a white core inside a cold
    // blue-grey body with a soft, slightly deeper edge, like snow seen against a bright sky.
    const deep = mixRgb(palette.frost, [40, 62, 92], 0.35);
    const dot = radialSprite(64, [
        [0, rgba(palette.snow, 1)],
        [0.26, rgba(mixRgb(palette.snow, palette.frost, 0.35), 0.95)],
        [0.5, rgba(palette.frost, 0.8)],
        [0.76, rgba(deep, 0.32)],
        [1, rgba(deep, 0)],
    ]);
    const bokeh = radialSprite(96, [
        [0, rgba(mixRgb(palette.snow, palette.frost, 0.25), 0.6)],
        [0.5, rgba(palette.frost, 0.42)],
        [0.76, rgba(deep, 0.3)],
        [0.9, rgba(deep, 0.1)],
        [1, rgba(deep, 0)],
    ]);
    return { dot, dotWarm: dot, bokeh, crystal: crystalSprite(96, theme, palette), mote: moteSprite(palette) };
}

function moteSprite(palette: SnowPalette) {
    const core = mixRgb(palette.gold, [255, 250, 236], 0.6);
    return radialSprite(64, [
        [0, rgba(core, 1)],
        [0.08, rgba(palette.gold, 0.95)],
        [0.24, rgba(palette.gold, 0.38)],
        [0.5, rgba(palette.ember, 0.1)],
        [1, rgba(palette.ember, 0)],
    ]);
}
