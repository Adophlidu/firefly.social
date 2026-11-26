'use client';

import { memo, type ReactNode } from 'react';

import { SinglePost } from '#/components/Posts/SinglePost.js';
import { getTakePresentation } from '#/components/Takes/takePresentation.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export interface PlainCommentCellProps {
    disableAnimate?: boolean;
    post: Post;
    /**
     * A reply inside another cell (`TakeReplies`): compact, without the Comment action (no deeper
     * nesting), and rendered as a comment.
     */
    nested?: boolean;
    /** Feed list key — forwarded to SinglePost so the scroll position is saved on navigation. */
    listKey?: string;
    /** Feed index — forwarded to SinglePost so the scroll position is saved on navigation. */
    index?: number;
    /** Extra content rendered between the comment body and the action bar (e.g. the match card). */
    bodyFooter?: ReactNode;
    /** Extra content rendered below the action bar, at the bottom of the cell (e.g. the replies toggle). */
    footer?: ReactNode;
    /**
     * What the Takes surface the cell is on is about: the body pill
     * (`TakeSnapshotBadge`) shows the post's snapshot only when it is about this
     * target. Left out (the legacy timeline supplies its own `bodyFooter`), no pill.
     */
    badgeTarget?: TakeBadgeTarget | null;
    /**
     * The parent Take of a nested reply: the reply shows the Take's live author badge
     * after its name and no position pill in its body.
     */
    parentTakeContext?: Ltp1Context | null;
    /**
     * The reply-compose payload of the cell's Comment action: the Takes surface's
     * reply payload (`TakesList`). Left out in the legacy timeline.
     */
    replyComposeOptions?: CommentComposeOptions;
}

/**
 * A stripped-down Lens post cell for the plain comments on a Takes surface —
 * legacy comments (`lpt1` posts, or another app's tagged posts) and every reply,
 * Take replies included — and the legacy World Cup timeline: no @handle, no more
 * menu, no non-Firefly source icon, only Comment / Like (with count) / Tips /
 * Share actions, plus the author's position snapshot pill. The look is the
 * `comment`, `comment-reply` or (under a Take) `reply` presentation of `getTakePresentation`.
 *
 * The badge renders inside the post body, just above the action bar. A
 * Polymarket pill resolves its market title + outcome label from the
 * PredictionContext event (event-detail Takes tab). In the legacy timeline the parent
 * (`LegacyCommentTimelineCell`) resolves them from its own event and supplies its own
 * `bodyFooter` (badge + match card), which takes precedence so the badge isn't
 * duplicated.
 */
export const PlainCommentCell = memo(function PlainCommentCell({
    disableAnimate,
    post,
    nested = false,
    listKey,
    index,
    bodyFooter,
    footer,
    badgeTarget = null,
    parentTakeContext,
    replyComposeOptions,
}: PlainCommentCellProps) {
    const { presentation, bodyFooter: presentationBodyFooter } = nested
        ? parentTakeContext
            ? getTakePresentation({ variant: 'reply', post, context: parentTakeContext })
            : getTakePresentation({ variant: 'comment-reply', post, badgeTarget })
        : getTakePresentation({
              variant: 'comment',
              post,
              badgeTarget,
              commentComposeOptions: replyComposeOptions,
              bodyFooter,
          });

    return (
        <SinglePost
            disableAnimate={disableAnimate}
            post={post}
            // Replies are Lens Comments whose `commentOn` is the top-level comment.
            // Render them as comments so SinglePost skips FeedActionType — otherwise
            // PostParent re-renders the parent as a thread above each reply (FW-7875).
            isComment={nested}
            presentation={presentation}
            listKey={listKey}
            index={index}
            bodyFooter={presentationBodyFooter}
            footer={footer}
        />
    );
});
