import { getReadableTextColor } from '@dimensiondev/utils/getReadableTextColor';
import type { CSSProperties } from 'react';

/** True when `color` is a 3- or 6-digit hex (with or without `#`). */
export function isValidHexColor(color: string | undefined): color is string {
    if (!color) return false;
    return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color.trim());
}

/**
 * Solid fill + readable text for a team / outcome colour.
 * Invalid or missing hex falls back to `fallback`.
 */
export function teamColorStyle(color: string | undefined, fallback = '#8B5CF6'): CSSProperties {
    const valid = isValidHexColor(color) ? color.trim() : fallback;
    return {
        backgroundColor: valid,
        color: getReadableTextColor(valid),
    };
}

/**
 * Soft (≈12% opacity) team fill with light-main text — sport buy chips and soft ActionButton.
 * Invalid or missing hex falls back to `fallback`.
 */
export function teamColorSoftStyle(color: string | undefined, fallback = '#8B5CF6'): CSSProperties {
    const valid = isValidHexColor(color) ? color.trim() : fallback;
    return {
        backgroundColor: `${valid}20`,
        color: 'var(--color-light-main, #181818)',
    };
}

/**
 * Low-opacity tint behind a logo (SportTeamDisplay): team colour at ~8% opacity.
 * Uses a gradient layer so it sits over ColorInitial's dark-mode backdrop
 * instead of replacing it.
 */
export function teamColorTintStyle(color: string | undefined, fallback = '#f0f0f0'): CSSProperties {
    const valid = isValidHexColor(color) ? color.trim() : fallback;
    return {
        backgroundImage: `linear-gradient(${valid}15, ${valid}15)`,
    };
}
