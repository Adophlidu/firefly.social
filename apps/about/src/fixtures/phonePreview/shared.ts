/**
 * Shared types, palette, and chrome configuration for the interactive phone
 * preview (see docs/FLOWS.md). Screens and overlays consume these fixtures —
 * no inline magic strings in components.
 */

export type Platform = 'farcaster' | 'x' | 'lens' | 'bluesky';

export type TopTab = 'Discover' | 'Following';
export type SubTab = 'Posts' | 'Predictions' | 'Swap' | 'Long Post' | 'DAO';
export type BottomTab = 'home' | 'search' | 'wallet' | 'predictions' | 'notifications';

/** Bottom-sheet / modal overlays. Extended as more flows land. */
export type Overlay =
    | null
    | 'claimResult'
    | 'compose' // Flow D
    | 'accountPicker' // Flow D2
    | 'luckyDropConfig' // Flow E2
    | 'buySheet' // Flow B2 — swap sheet
    | 'swapResult' // Flow B3 — swap success
    | 'orderConfirm' // Flow C2 — buy/order sheet
    | 'orderResult' // Flow C3 — order success
    | 'claimConfirm' // Flow C4 — claim confirmation modal
    | 'claimModal' // Flow E4
    | 'postDetail'; // Flow H3

/**
 * A feed author. Avatars are generated locally (no image files): an emoji on a
 * gradient disc when provided, otherwise a colored circle + initials.
 */
export interface Author {
    displayName: string;
    handle?: string;
    initials: string;
    platform: Platform;
    /** When the post was cross-posted from another network. */
    crossPostPlatform?: Platform;
    verified?: boolean;
    /** Solid avatar background; falls back to a platform color. */
    color?: string;
    /** Emoji rendered inside the avatar disc. */
    emoji?: string;
    /** Two-stop gradient for the avatar disc (overrides `color`). */
    gradient?: readonly [string, string];
    /** Portrait image path; emoji/gradient render as fallback. */
    avatar?: string;
    /** How the avatar image fills the disc. Defaults to `cover`. */
    avatarFit?: 'cover' | 'contain';
}

/**
 * Phone-interior palette. The phone has its own self-contained design system
 * (dark app chrome) rather than inheriting the marketing-site tokens, but the
 * accent values intentionally match panda.config.ts.
 */
export const C = {
    bg: '#08090a',
    surface: '#14171a',
    surfaceSolid: '#14171a',
    surfaceRaised: '#2c2c2e',
    hairline: 'rgba(255,255,255,0.10)',
    textMain: '#f5f5f7',
    textMuted: '#9ca5ad',
    textFaint: '#636366',
    green: '#0cbb75',
    greenDeep: '#165c41',
    red: '#ef4444',
    purple: '#7c6bff',
    pink: '#e84bd6',
    yellow: '#f5c518',
    polymarket: '#1c63d6',
} as const;

/**
 * Clean sans for the dense app UI. The marketing site's body font
 * (Space Grotesk) is too display-oriented at app scale, so the phone
 * interior uses Inter — see https://fonts.google.com/specimen/Inter
 */
export const PHONE_FONT = 'var(--font-inter), system-ui, sans-serif';

/** Amount entry type shared by BuySheet and OrderConfirmSheet. */
export const AMOUNT_INPUT_STYLE = {
    fontFamily: PHONE_FONT,
    fontWeight: 800,
    fontVariantNumeric: 'tabular-nums' as const,
    letterSpacing: -2,
    lineHeight: 1,
};

export const PLATFORM_META: Record<Platform, { label: string; color: string }> = {
    farcaster: { label: 'Farcaster', color: '#8b65ff' },
    x: { label: 'X', color: '#ffffff' },
    lens: { label: 'Lens', color: '#abfe2c' },
    bluesky: { label: 'Bluesky', color: '#0085ff' },
};

export const TOP_TABS: readonly TopTab[] = ['Discover', 'Following'];
export const SUB_TABS: readonly SubTab[] = ['Posts', 'Predictions', 'Swap', 'Long Post', 'DAO'];

export const BOTTOM_NAV: readonly { id: BottomTab; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'predictions', label: 'Predictions' },
    { id: 'wallet', label: 'Wallet' },
    { id: 'search', label: 'Search' },
    { id: 'notifications', label: 'Notifications' },
];

export const STATUS_BAR = {
    time: '11:14',
} as const;

/** Logged-in user shown in the phone chrome (TopNav profile avatar). */
export const CURRENT_USER: Author = {
    displayName: 'Jess',
    handle: '@jesschen',
    initials: 'JC',
    platform: 'farcaster',
    avatar: '/about/profiles/jess.jpg',
    avatarFit: 'cover',
    color: C.bg,
};
