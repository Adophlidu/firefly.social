import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';

const FIRST_COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)/i;

/** A solid text color for a tier; gradient palettes fall back to their first color stop. */
export function getTierTextColor(tier: string | null | undefined): string {
    const { background } = getTierColor(normalizeTier(tier));
    if (!background.includes('gradient')) return background;
    return background.match(FIRST_COLOR)?.[0] ?? 'currentColor';
}
