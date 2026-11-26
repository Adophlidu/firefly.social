'use client';

import { memo, type ReactNode, useContext, useMemo } from 'react';

import type { PostActionsMask } from '#/components/Actions/PostActions.js';
import { PositionBadge } from '#/components/Posts/PositionBadge.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';
import { PredictionContext } from '#/components/Prediction/PredictionContext.js';
import { buildTakeReplyOptions } from '#/components/Takes/takeActions.js';
import { buildOrbComposePayload, type Lpt1PositionInput } from '#/helpers/lpt1.js';
import { resolvePositionDisplayContext } from '#/helpers/prediction/lpt1PositionDisplay.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';
import type { SportTeam } from '#/types/prediction.js';

export interface PlainCommentCellProps {
    disableAnimate?: boolean;
    post: Post;
    /** Optional sport teams [home (index 0), away (index 1)] for the position badge. */
    teams?: [SportTeam?, SportTeam?];
    /** Drop the comment action (used for replies, which have no deeper nesting). */
    hideCommentAction?: boolean;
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
     * (`!hideCommentAction`) and an `eventSlug` is given, the reply carries the
     * replier's own LPT-1 position (same as a legacy root comment) so its position
     * pill renders. Omit on feed cells / replies (`hideCommentAction`) — those keep
     * the default position-less reply composer.
     */
    eventSlug?: string;
    /** The replier's own position in the event, pre-fetched by the page (largest holding). */
    position?: Lpt1PositionInput | null;
    /**
     * Position pill override. Defaults to the Polymarket `PositionBadge` (resolved
     * from PredictionContext); non-Polymarket surfaces (perps, token) pass their
     * own badge built from the post's position side channel.
     */
    badge?: ReactNode;
    /**
     * Badge after the author's name (replies under a Take). When set, the cell
     * renders no position pill in its body.
     */
    headerBadge?: ReactNode;
    /**
     * Reply-compose override. Defaults to the Polymarket reply payload
     * (`buildOrbComposePayload({ eventSlug, position, scope: 'reply' })`);
     * non-Polymarket surfaces pass their own surface's reply payload.
     */
    replyComposeOptions?: CommentComposeOptions;
    /** A reply inside another cell: see `SinglePost`'s `compact`. */
    compact?: boolean;
}

/**
 * A stripped-down Lens post cell for the plain comments on a Takes surface —
 * legacy comments (`lpt1` posts, or another app's tagged posts) and every reply,
 * Take replies included — and the legacy World Cup timeline: no @handle, no more
 * menu, no non-Firefly source icon, only Comment / Like (with count) / Tips /
 * Share actions, plus an optional PositionBadge.
 *
 * The badge renders inside the post body, just above the action bar. It
 * resolves its market title + outcome label from the PredictionContext event
 * (event-detail Takes tab). In the legacy timeline the parent
 * (`LegacyCommentTimelineCell`) resolves them from its own event and supplies its own
 * `bodyFooter` (badge + match card), which takes precedence so the badge isn't
 * duplicated.
 */
export const PlainCommentCell = memo(function PlainCommentCell({
    disableAnimate,
    post,
    teams,
    hideCommentAction = false,
    listKey,
    index,
    bodyFooter,
    footer,
    eventSlug,
    position,
    badge,
    headerBadge,
    replyComposeOptions,
    compact = false,
}: PlainCommentCellProps) {
    const { event } = useContext(PredictionContext);
    const { marketTitle, outcomeLabel } = useMemo(
        () => resolvePositionDisplayContext(post, event?.markets),
        [post, event?.markets],
    );

    const actionsMask: PostActionsMask = {
        mirror: true,
        collect: true,
        bookmark: true,
        comment: hideCommentAction,
        statistics: true,
    };

    // Only the top-level comment cell (reply action visible) on the event
    // detail page threads the replier's LPT-1 position onto its replies. Reply
    // cells (`hideCommentAction`) and feed cells (no `eventSlug`) stay default.
    // `scope: 'reply'` emits the position block only (no event/worldcup
    // discovery tags) so the reply nests under its parent via TakeReplies instead
    // of surfacing as a standalone root post in the event/World Cup feeds.
    // Non-Polymarket surfaces (perps, token) pass their own `replyComposeOptions`.
    const defaultCommentComposeOptions = useMemo(
        () =>
            !hideCommentAction && eventSlug
                ? {
                      ...buildTakeReplyOptions(),
                      ...buildOrbComposePayload({ eventSlug, position, scope: 'reply' }),
                  }
                : undefined,
        [hideCommentAction, eventSlug, position],
    );
    const commentComposeOptions = replyComposeOptions ?? defaultCommentComposeOptions;

    return (
        <SinglePost
            disableAnimate={disableAnimate}
            post={post}
            // Replies are Lens Comments whose `commentOn` is the top-level comment.
            // Render them as comments so SinglePost skips FeedActionType — otherwise
            // PostParent re-renders the parent as a thread above each reply (FW-7875).
            isComment={hideCommentAction}
            hideHeaderHandle
            hideMoreMenu
            hideNonFireflySourceIcon
            showLikeCount
            actionsMask={actionsMask}
            commentComposeOptions={commentComposeOptions}
            listKey={listKey}
            index={index}
            headerBadge={headerBadge}
            compact={compact}
            bodyFooter={
                bodyFooter ??
                (headerBadge ? null : (
                    <div className={compact ? 'ml-10' : 'ml-[52px]'}>
                        {badge ?? (
                            <PositionBadge
                                post={post}
                                teams={teams}
                                marketTitle={marketTitle}
                                outcomeLabel={outcomeLabel}
                            />
                        )}
                    </div>
                ))
            }
            footer={footer}
        />
    );
});
