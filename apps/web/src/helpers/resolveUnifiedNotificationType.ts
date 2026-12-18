import { NotificationType } from '@dimensiondev/enums';

import { NotificationType as FireflyNotificationType } from '#/providers/types/Firefly.js';

/**
 * Farcaster v2 rows carry no numeric `notificationType`; the backend derives
 * their `subType` from the same mapping, so the client inverts it to reuse the
 * `/v3/farcaster-hub` formatter.
 */
export const FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE: Record<string, FireflyNotificationType> = {
    likes: FireflyNotificationType.CastBeLiked,
    recasts: FireflyNotificationType.CastBeRecasted,
    reply: FireflyNotificationType.CastBeReplied,
    follows: FireflyNotificationType.BeFollowed,
    mention: FireflyNotificationType.BeMentioned,
    quote: FireflyNotificationType.BeQuoted,
};

/** Social notification types a v2 `lens` row can decode into. */
type LensNotificationType = Extract<
    NotificationType,
    | NotificationType.Reaction
    | NotificationType.Comment
    | NotificationType.Mention
    | NotificationType.Quote
    | NotificationType.Mirror
    | NotificationType.Follow
>;

/** What a v2 row resolves to; `null` means the row must be skipped. */
export type UnifiedNotificationType =
    | { kind: 'firefly'; type: NotificationType }
    | { kind: 'swapQuote' }
    | { kind: 'farcaster'; notificationType: FireflyNotificationType }
    | { kind: 'lens'; type: LensNotificationType }
    /** Firefly `announcement` rows: rendered from their title/body/link. */
    | { kind: 'announcement' }
    /** A main type this client does not know: rendered like an announcement when it carries text. */
    | { kind: 'unknown' };

const LENS_SUBTYPE_TO_TYPE: Record<string, LensNotificationType> = {
    likes: NotificationType.Reaction,
    comment: NotificationType.Comment,
    mention: NotificationType.Mention,
    quote: NotificationType.Quote,
    mirror: NotificationType.Mirror,
    follows: NotificationType.Follow,
};

const MAIN_TYPE_TO_FIREFLY_TYPE: Record<string, NotificationType> = {
    copyTrade: NotificationType.Copy,
    copy: NotificationType.Copy,
    like: NotificationType.LikeSwap,
    like_matters: NotificationType.LikeMatters,
    like_mirror: NotificationType.LikeMirror,
    like_paragraph: NotificationType.LikeParagraph,
    like_limo: NotificationType.LikeLimo,
    like_bets: NotificationType.LikeBets,
    like_dao: NotificationType.LikeDAO,
    reward: NotificationType.PredictionReward,
    rank_reward: NotificationType.PredictionReward,
    // The iOS app queries all three aliases; keep them aligned so rows from any
    // ingestion era resolve.
    polymarket_reward: NotificationType.PredictionReward,
    token_tips: NotificationType.Tips,
    schedule_posts: NotificationType.Schedule,
    perps_filled: NotificationType.PerpsFilled,
    perps_liquidated: NotificationType.PerpsLiquidated,
    perps_near_liq: NotificationType.PerpsNearLiq,
    perps_sl: NotificationType.PerpsSl,
    perps_tp: NotificationType.PerpsTp,
};

/**
 * Main types the `all` query returns that web deliberately does not render:
 * `swaps`/`tokens` have no tab or renderer. They must not reach the
 * unknown-type fallback.
 */
const SKIPPED_MAIN_TYPES = new Set(['swaps', 'tokens']);

/**
 * Resolves a v2 notification row's `mainType`/`subType` pair to the client
 * notification shape it should be formatted into. A known main type with an
 * unknown subType, and the skipped main types, return null (dropped). Any
 * other main type resolves to `unknown`, so a type the backend adds later still
 * shows its title/body instead of disappearing (MX-19423).
 */
export function resolveUnifiedNotificationType(mainType: string, subType: string): UnifiedNotificationType | null {
    switch (mainType) {
        case 'farcaster':
        case 'farcaster-hub': {
            const notificationType = FARCASTER_SUBTYPE_TO_NOTIFICATION_TYPE[subType];
            return notificationType !== undefined ? { kind: 'farcaster', notificationType } : null;
        }
        case 'lens': {
            const type = LENS_SUBTYPE_TO_TYPE[subType];
            return type !== undefined ? { kind: 'lens', type } : null;
        }
        case 'quote':
            return { kind: 'swapQuote' };
        case 'announcement':
            return { kind: 'announcement' };
        default: {
            if (SKIPPED_MAIN_TYPES.has(mainType)) return null;
            const type = MAIN_TYPE_TO_FIREFLY_TYPE[mainType];
            return type !== undefined ? { kind: 'firefly', type } : { kind: 'unknown' };
        }
    }
}
