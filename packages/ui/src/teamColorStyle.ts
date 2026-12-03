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
