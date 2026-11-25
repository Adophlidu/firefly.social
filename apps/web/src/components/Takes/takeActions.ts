import type { PostActionsMask } from '#/components/Actions/PostActions.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';

/** A Take shows exactly Comment, Like, Tips and Share. */
export const TAKE_ACTIONS_MASK: PostActionsMask = {
    mirror: true,
    collect: true,
    bookmark: true,
    statistics: true,
};

/**
 * Replies to a Take opened outside its market / asset tab (the post detail
 * page) go out like the tabs' replies, through the Firefly Lens account and
 * without LTP-1 tags, so they nest under the Take. The replier's position
 * snapshot is left out: it needs the tab's own market data.
 */
export const TAKE_REPLY_COMPOSE_OPTIONS: CommentComposeOptions = {
    lpt1Tags: [],
    lockThread: true,
    useFireflyLensAccount: true,
};
