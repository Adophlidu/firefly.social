/** Renaiss Fair verification page; append `?machine=<onChainPackId>`. */
export const RENAISS_FAIR_VERIFY_URL = 'https://fair.renaiss.xyz/verify-a-gacha';

/** The backend accepts only these pull quantities. */
export const GACHA_QUANTITY_STEPS = [1, 5, 10] as const;
export type GachaQuantity = (typeof GACHA_QUANTITY_STEPS)[number];

/**
 * Account setup: createAccount answers at once (`status: 'pending'` while the backend signs in the
 * hosted EOA and approves the contracts in the background), so `GET account` is polled every 1.5 s
 * as the backend asks. When an attempt failed and the account is still `none` (or carries no status)
 * 30 s later, createAccount is called again; an account that stays `pending` is re-posted only after
 * 3 minutes (the call resumes the background setup). The whole setup gives up after 5 minutes.
 */
export const RENAISS_ACCOUNT_POLL_INTERVAL = 1_500;
export const RENAISS_ACCOUNT_RETRY_INTERVAL = 30_000;
export const RENAISS_ACCOUNT_PENDING_RETRY_INTERVAL = 3 * 60 * 1_000;
export const RENAISS_ACCOUNT_POLL_TIMEOUT = 5 * 60 * 1_000;

/**
 * A withdrawal: `POST wallet/withdraw` answers with a session; the backend funds the hosted EOA
 * with gas, approves and broadcasts in the background, so the session is polled every 2 s until it
 * carries the transaction hash (the chain status is polled separately afterwards).
 */
export const RENAISS_WITHDRAW_SESSION_POLL_INTERVAL = 2_000;
export const RENAISS_WITHDRAW_SESSION_POLL_TIMEOUT = 5 * 60 * 1_000;

export interface TierPalette {
    /** A CSS color or gradient, applied through the `background` style. */
    background: string;
    foreground: string;
}

const GRAY: TierPalette = { background: '#9CA3AF', foreground: '#FFFFFF' };
const ORANGE: TierPalette = { background: '#F5A524', foreground: '#FFFFFF' };
const PURPLE: TierPalette = { background: '#8B5CF6', foreground: '#FFFFFF' };

/** Tier chip colors from the Figma design, keyed by the upper-cased tier name (see `normalizeTier`). */
export const TIER_COLORS: Record<string, TierPalette> = {
    TOP: ORANGE,
    S: ORANGE,
    A: { background: '#FACC15', foreground: '#FFFFFF' },
    B: { background: '#F43F5E', foreground: '#FFFFFF' },
    C: PURPLE,
    D: GRAY,
    LEGENDARY: { background: 'linear-gradient(90deg, #EC4899 0%, #8B5CF6 100%)', foreground: '#FFFFFF' },
    EPIC: PURPLE,
    RARE: { background: '#3B82F6', foreground: '#FFFFFF' },
    UNCOMMON: { background: '#22C55E', foreground: '#FFFFFF' },
    COMMON: GRAY,
};

/** Fallback for tier names the palette does not know. */
export const DEFAULT_TIER_COLOR = GRAY;

/** The Renaiss pastel gradient used by the buyback info bar. */
export const RENAISS_GRADIENT =
    'linear-gradient(90deg, rgba(255, 233, 110, 0.5) 0%, rgba(255, 104, 99, 0.5) 33.333%, rgba(103, 96, 255, 0.5) 66.667%, rgba(48, 79, 255, 0.5) 100%)';

/**
 * The pack image (the floating, rotating pack). Renaiss keeps it in the pack's media folder as one
 * of these files; its own site reads the URL from a field (`imageUrl`) that the builder API our
 * backend proxies does not expose, so the candidates are tried in order.
 */
export const PACK_IMAGE_FILE_NAMES = ['pack rotate.gif', 'pack.gif'] as const;

/**
 * Optimised copies of the pack image (200x200 animated webp, ~130 KB instead of a ~1 MB gif) that
 * renaiss.xyz ships with its site, keyed by the pack's media folder (see `getPackMediaKey`). Only a
 * fast path: the file names carry a content hash, so a stale entry just fails over to the gif.
 */
export const PACK_RENDER_URLS: Record<string, string> = {
    'pokemon-28': 'https://www.renaiss.xyz/pack-renders/pokemon-28-393661aed5.webp',
    'pokemon-48': 'https://www.renaiss.xyz/pack-renders/pokemon-48-7248a1bbaa.webp',
    'pokemon-88': 'https://www.renaiss.xyz/pack-renders/pokemon-88-e4b93a076f.webp',
    'pokemon-248': 'https://www.renaiss.xyz/pack-renders/pokemon-248-71502b7492.webp',
    eden: 'https://www.renaiss.xyz/pack-renders/eden-c10acd9f8d.webp',
};
