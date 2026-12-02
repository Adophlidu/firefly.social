import { z } from 'zod/v4';

/**
 * Shared by every OpenUI layout node: the tone enum, the enum lookup and the
 * one table that maps a tone to Firefly token classes.
 *
 * A prop can arrive half-streamed (`"warn"` on its way to `"warning"`), so an
 * enum is never trusted: read it through `lookup` or `toneClass`, which fall
 * back to a default instead of rendering an unknown class.
 */

export const TONE = z.enum(['neutral', 'success', 'danger', 'warning']);

type Tone = z.infer<typeof TONE>;

/**
 * `text` tints a value (neutral stays the main text colour), `label` tints a
 * secondary line (neutral recedes to the second colour), `soft` is a tinted
 * surface with matching text, `solid` fills a bar or marker, and `stroke` is
 * an SVG stroke colour.
 */
interface ToneClasses {
    text: string;
    label: string;
    soft: string;
    solid: string;
    stroke: string;
}

const TONE_CLASS: Record<Tone, ToneClasses> = {
    neutral: {
        text: 'text-main',
        label: 'text-second',
        soft: 'bg-bg text-second',
        solid: 'bg-main',
        stroke: 'var(--color-second)',
    },
    success: {
        text: 'text-success',
        label: 'text-success',
        soft: 'bg-success/10 text-success',
        solid: 'bg-success',
        stroke: 'rgb(var(--color-success))',
    },
    danger: {
        text: 'text-danger',
        label: 'text-danger',
        soft: 'bg-danger/10 text-danger',
        solid: 'bg-danger',
        stroke: 'rgb(var(--color-danger))',
    },
    warning: {
        text: 'text-warn',
        label: 'text-warn',
        soft: 'bg-warn/10 text-warn',
        solid: 'bg-warn',
        stroke: 'rgb(var(--color-warn))',
    },
};

export function lookup(table: Record<string, string>, key: string | undefined, fallback: string): string {
    return (key === undefined ? undefined : table[key]) ?? table[fallback] ?? '';
}

/** The classes for `slot` of a tone the model wrote; anything unreadable reads as `neutral`. */
export function toneClass(tone: string | undefined, slot: keyof ToneClasses): string {
    const parsed = TONE.safeParse(tone);
    return TONE_CLASS[parsed.success ? parsed.data : 'neutral'][slot];
}
