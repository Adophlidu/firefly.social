import type { PostActionsMask } from '#/components/Actions/PostActions.js';
import { fireflyPositionAttribute, type Ltp1FireflyPosition } from '#/helpers/takes/fireflyPosition.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';

/** A Take shows exactly Comment, Like, Tips and Share. */
export const TAKE_ACTIONS_MASK: PostActionsMask = {
    mirror: true,
    collect: true,
    bookmark: true,
    statistics: true,
};

/**
 * The compose options of a Take reply: it goes out through the Firefly Lens
 * account without LTP-1 tags, so it nests under its Take and never matches a
 * surface's tag query. `position` is the replier's own position snapshot on a
 * perps or token surface; a feed or the post detail page has no market of its
 * own and passes none. Prediction-event replies spread the legacy `lpt1`
 * position payload over these options (`buildOrbComposePayload`).
 */
export function buildTakeReplyOptions(position?: Ltp1FireflyPosition | null): CommentComposeOptions {
    return {
        takeTags: [],
        takeAttributes: position ? [fireflyPositionAttribute(position)] : undefined,
        lockThread: true,
        useFireflyLensAccount: true,
        composeKind: 'take-reply',
    };
}

/** Replies to a Take opened from a feed or the post detail page. */
export const TAKE_REPLY_COMPOSE_OPTIONS = buildTakeReplyOptions();
