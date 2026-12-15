import { usdtBaseUnitsToUsd } from '@dimensiondev/renaiss/formatUsdtBaseUnits';
import { getTierColor } from '@dimensiondev/renaiss/getTierColor';
import { normalizeTier } from '@dimensiondev/renaiss/normalizeTier';
import type { CardPack } from '@dimensiondev/renaiss/types';

/** Width / height of a graded slab. */
export const SLAB_RATIO = 0.569;

/**
 * Where the slab sits inside the square card render (`nft_image.jpg`), as fractions of the square.
 * The stage crops the render to it, and the hand-off to the result modal lands on it.
 */
export const SLAB_IN_RENDER = { left: 0.272, top: 0.07, width: 0.459 };

/** How hot a tier is, 0 (the common tier) to 4 (legendary); drives how far the reveal escalates. */
const TIER_HEAT: Record<string, number> = {
    D: 0,
    COMMON: 0,
    C: 0,
    UNCOMMON: 0,
    B: 1,
    RARE: 1,
    A: 2,
    EPIC: 2,
    S: 3,
    TOP: 3,
    LEGENDARY: 4,
};

/** The light of each escalation step, coolest first; the last step of a pull uses its tier's own color. */
const HEAT_COLORS = ['#8B5CF6', '#F43F5E', '#FACC15', '#FF7A1A', '#EC4899'];

export const NEUTRAL_GLOW = '#9DB2FF';

export function getTierHeat(tier: string | null | undefined) {
    return TIER_HEAT[normalizeTier(tier)] ?? 0;
}

/** The tier's chip color as a 6-digit hex (the stage appends alpha to it); gradients fall back to the heat color. */
export function getTierGlow(tier: string | null | undefined) {
    const { background } = getTierColor(tier);
    return /^#[0-9a-f]{6}$/i.test(background) ? background : HEAT_COLORS[getTierHeat(tier)];
}

/** The colors the seal climbs through before it breaks: one per heat level up to the pull's best tier. */
export function getGlowLadder(tier: string | null | undefined) {
    const heat = getTierHeat(tier);
    return [...HEAT_COLORS.slice(0, heat), getTierGlow(tier)];
}

/** What the giant mark behind a revealed card reads: the tier letter, or the tier's name. */
export function getTierMark(tier: string | null | undefined) {
    const normalized = normalizeTier(tier);
    if (!normalized) return null;
    return normalized.length === 1 ? normalized : normalized.charAt(0) + normalized.slice(1).toLowerCase();
}

/** 0, 1 or 2 by the pack price: pricier packs get a denser, richer stage. */
export function getPackGrade(pack: Pick<CardPack, 'priceInUsdt'>) {
    const usd = usdtBaseUnitsToUsd(pack.priceInUsdt);
    if (!usd?.isFinite() || usd.lt(40)) return 0;
    return usd.lt(100) ? 1 : 2;
}
