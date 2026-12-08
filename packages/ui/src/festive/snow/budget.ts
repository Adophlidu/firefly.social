/**
 * Particle budget of the festive snowfall: how many flakes each depth layer may draw, from the
 * viewport area, the device and the theme. Pure, so the numbers can be tested and reasoned about.
 *
 * Reference points (dark theme, capable device, `full`):
 *   360×780 phone (0.28 MP)      far 26 · mid 13 · near 3 · motes 4   →  46
 *   1440×900 laptop (1.30 MP)    far 78 · mid 36 · near 9 · motes 7   → 130
 *   2560×1440 desktop (3.69 MP)  far 120 · mid 70 · near 22 · motes 8 → 220 (the caps)
 * Light theme draws ~70 % of that (tinted flakes on white read denser), a low-power device ~55 %,
 * `calm` drops the in-front near layer and the gold motes and keeps ~half of the rest.
 */

export type SnowIntensity = 'full' | 'calm' | 'still';
export type SnowTheme = 'dark' | 'light';

export interface SnowBudget {
    far: number;
    mid: number;
    near: number;
    motes: number;
}

export interface SnowBudgetInput {
    /** Viewport size in CSS pixels. */
    width: number;
    height: number;
    theme: SnowTheme;
    intensity: SnowIntensity;
    /** `navigator.hardwareConcurrency <= 4`, `deviceMemory <= 4` or Save-Data. */
    lowPower: boolean;
}

/** Flakes per CSS megapixel before caps and multipliers. */
const DENSITY = { far: 60, mid: 28, near: 7 } as const;
/** Small screens still need enough flakes to read as snowfall at all. */
const FLOOR = { far: 26, mid: 13, near: 3 } as const;
/** Upper bounds that keep a 4K/5K monitor inside the frame budget. */
const CAP = { far: 120, mid: 70, near: 22 } as const;

const SMALL_SCREEN_WIDTH = 768;

/** Total particle ceiling at `full`; a blizzard may briefly exceed it by `BLIZZARD_DENSITY`. */
export const SNOW_PARTICLE_CAP = 220;

/** Density multiplier at the peak of a blizzard. The pools are allocated for it up front. */
export const BLIZZARD_DENSITY = 1.8;

function layerCount(megapixels: number, layer: keyof typeof DENSITY) {
    return Math.min(CAP[layer], Math.max(FLOOR[layer], Math.round(DENSITY[layer] * megapixels)));
}

export function computeSnowBudget(input: SnowBudgetInput): SnowBudget {
    const width = Math.max(0, input.width);
    const height = Math.max(0, input.height);
    if (!width || !height) return { far: 0, mid: 0, near: 0, motes: 0 };

    const megapixels = (width * height) / 1_000_000;
    const small = width < SMALL_SCREEN_WIDTH;

    let far = layerCount(megapixels, 'far');
    let mid = layerCount(megapixels, 'mid');
    let near = layerCount(megapixels, 'near');
    let motes = small ? 4 : megapixels > 2 ? 8 : 7;

    let scale = 1;
    if (input.theme === 'light') scale *= 0.7;
    if (input.lowPower) scale *= 0.55;
    far *= scale;
    mid *= scale;
    // The near layer paints in front of the content: light theme keeps it extra sparse, since
    // its tinted flakes are the only ones with a visible edge over white text backgrounds.
    near *= scale * (input.theme === 'light' ? 0.85 : 1);
    if (input.theme === 'light') motes = Math.min(motes, 4);
    if (input.lowPower) motes = Math.min(motes, 4);

    if (input.intensity === 'calm' || input.intensity === 'still') {
        far *= input.intensity === 'calm' ? 0.6 : 0.75;
        mid *= 0.5;
        // Calm routes (trading, charts, order forms) get nothing in front of the content and no
        // gold glow that could read as a price signal.
        near = input.intensity === 'still' ? near * 0.6 : 0;
        motes = input.intensity === 'still' ? Math.min(motes, 3) : 0;
    }

    return {
        far: Math.round(far),
        mid: Math.round(mid),
        near: Math.round(near),
        motes: Math.round(motes),
    };
}

export function totalParticles(budget: SnowBudget) {
    return budget.far + budget.mid + budget.near + budget.motes;
}

interface NavigatorHints {
    hardwareConcurrency?: number;
    deviceMemory?: number;
    connection?: { saveData?: boolean };
}

/** Reads the device hints the budget scales down for. Missing hints count as capable. */
export function isLowPowerDevice(nav: NavigatorHints | undefined): boolean {
    if (!nav) return false;
    if (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 4)
        return true;
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory <= 4) return true;
    return nav.connection?.saveData === true;
}
