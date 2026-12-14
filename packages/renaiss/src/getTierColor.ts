import { DEFAULT_TIER_COLOR, TIER_COLORS, type TierPalette } from '#/constants.js';
import { normalizeTier } from '#/normalizeTier.js';

/** The chip palette for a tier name; unknown tiers get the neutral gray. */
export function getTierColor(name: string | null | undefined): TierPalette {
    return TIER_COLORS[normalizeTier(name)] ?? DEFAULT_TIER_COLOR;
}
