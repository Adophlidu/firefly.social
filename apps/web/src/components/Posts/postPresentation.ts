import type { ReactNode } from 'react';

import type { PostActionsMask } from '#/components/Actions/PostActions.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';

/**
 * Changes to the default post cell, passed as one object. Every field names its effect; a field
 * left out (or the whole object) keeps the default. `SinglePost` honours every field; `ThreadBody`
 * the header hide / badge fields and the action-bar fields (it lays out its own header time, body
 * and indent).
 */
export interface PostPresentation {
    /** Header: hide the @handle. */
    hideHeaderHandle?: boolean;
    /** Header: hide the more (…) menu. */
    hideMoreMenu?: boolean;
    /** Header: hide the non-Firefly source icon (the Firefly icon stays). */
    hideNonFireflySourceIcon?: boolean;
    /** Header: rendered after the author's name, before the time. */
    headerBadge?: ReactNode;
    /** Header: show the relative time on the post detail page too. */
    showHeaderDate?: boolean;
    /** Body: stay under the name column on the post detail page, like a timeline cell. */
    indentDetailBody?: boolean;
    /** A reply inside another cell: 32px avatar, 40px text indent, no padding, rule or hover fill. */
    compact?: boolean;
    /** Action bar: the actions to drop. */
    actionsMask?: PostActionsMask;
    /** Action bar: show the Like count (hidden by default). */
    showLikeCount?: boolean;
    /** Action bar: reply-compose overrides forwarded to the Comment action. */
    commentComposeOptions?: CommentComposeOptions;
}

/** The meta line and action grid under the main post of the post detail page. */
export interface PostDetailMetaPresentation {
    /** Only the date, comments, likes and the publishing app (`PostStatistics` `condensed`). */
    condensedStatistics?: boolean;
    statisticsClassName: string;
    actionsClassName: string;
    actionsMask?: PostActionsMask;
    /** Forwarded to the Comment action and the quick reply. */
    commentComposeOptions?: CommentComposeOptions;
}

export const DEFAULT_POST_DETAIL_META: PostDetailMetaPresentation = {
    statisticsClassName: 'mb-1.5 px-3',
    actionsClassName: 'py-3 pl-2 pr-4',
};
