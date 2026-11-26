'use client';

import { memo, type ReactNode, useMemo } from 'react';

import { SinglePost } from '#/components/Posts/SinglePost.js';
import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { getTakePresentation } from '#/components/Takes/takePresentation.js';
import { buildOrbComposePayload, type Lpt1PositionInput } from '#/helpers/lpt1.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { TakeBadgeFamily } from '#/helpers/takes/takeBadges.js';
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
     * Event slug for the reply compose path. When this cell exposes a reply action
     * (`!nested`) and an `eventSlug` is given, the reply carries the
     * replier's own LPT-1 position (same as a legacy root comment) so its position
     * pill renders. Omit on feed cells / replies (`nested`) — those keep
     * the default position-less reply composer.
     */
    eventSlug?: string;
    /** The replier's own position in the event, pre-fetched by the page (largest holding). */
    position?: Lpt1PositionInput | null;
    /**
     * Which position snapshot the body pill shows (`TakeSnapshotBadge`): the
     * family of the Takes surface the cell is on. Defaults to Polymarket, whose
     * pill reads its event from PredictionContext.
     */
    badgeFamily?: TakeBadgeFamily;
    /**
     * The parent Take of a nested reply: the reply shows the Take's live author badge
     * after its name and no position pill in its body.
     */
    parentTakeContext?: Ltp1Context | null;
    /**
     * Reply-compose override. Defaults to the Polymarket reply payload
     * (`buildOrbComposePayload({ eventSlug, position, scope: 'reply' })`);
     * non-Polymarket surfaces pass their own surface's reply payload.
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
    eventSlug,
    position,
    badgeFamily = 'polymarket',
    parentTakeContext,
    replyComposeOptions,
}: PlainCommentCellProps) {
    // Only the top-level comment cell (reply action visible) on the event
    // detail page threads the replier's LPT-1 position onto its replies. Reply
    // cells (`nested`) and feed cells (no `eventSlug`) stay default.
    // `scope: 'reply'` emits the position block only (no event/worldcup
    // discovery tags) so the reply nests under its parent via TakeReplies instead
    // of surfacing as a standalone root post in the event/World Cup feeds.
    // Non-Polymarket surfaces (perps, token) pass their own `replyComposeOptions`.
    const defaultCommentComposeOptions = useMemo(
        () =>
            !nested && eventSlug
                ? {
                      ...buildTakeReplyOptions(),
                      ...buildOrbComposePayload({ eventSlug, position, scope: 'reply' }),
                  }
                : undefined,
        [nested, eventSlug, position],
    );

    const { presentation, bodyFooter: presentationBodyFooter } = nested
        ? parentTakeContext
            ? getTakePresentation({ variant: 'reply', post, context: parentTakeContext })
            : getTakePresentation({ variant: 'comment-reply', post, badgeFamily })
        : getTakePresentation({
              variant: 'comment',
              post,
              badgeFamily,
              commentComposeOptions: replyComposeOptions ?? defaultCommentComposeOptions,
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
