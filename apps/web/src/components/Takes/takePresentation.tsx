import type { ReactNode } from 'react';

import type { PostDetailMetaPresentation, PostPresentation } from '#/components/Posts/postPresentation.js';
import { TAKE_ACTIONS_MASK, TAKE_REPLY_COMPOSE_OPTIONS } from '#/components/Takes/takeActions.js';
import { TakeAuthorBadge } from '#/components/Takes/TakeAuthorBadge.js';
import { TakeQuotedCardSlot } from '#/components/Takes/TakeQuotedCardSlot.js';
import { TakeSnapshotBadge } from '#/components/Takes/TakeSnapshotBadge.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import { isTakeAboutTarget, type TakeTarget } from '#/helpers/takes/take.js';
import type { TakeBadgeTarget } from '#/helpers/takes/takeBadges.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** A reply has no deeper nesting: Like, Tips and Share only. */
const REPLY_ACTIONS_MASK = { ...TAKE_ACTIONS_MASK, comment: true };

/** Every Take and plain comment: no @handle, no more menu and no non-Firefly source icon. */
const STRIPPED_HEADER = {
    hideHeaderHandle: true,
    hideMoreMenu: true,
    hideNonFireflySourceIcon: true,
} satisfies PostPresentation;

/** Plain comments and every reply also show the Like count. */
const PLAIN_COMMENT = { ...STRIPPED_HEADER, showLikeCount: true } satisfies PostPresentation;

export type TakePresentationRequest =
    /** A Take in a list (`TakeCell`). */
    | {
          variant: 'cell';
          post: Post;
          context: Ltp1Context;
          /** The surface's own target: a Take about it drops its market / asset card. */
          target?: TakeTarget;
          commentComposeOptions?: CommentComposeOptions;
      }
    /** The main post of a Take's detail page (`PostDetailPost`) and the meta line under it. */
    | { variant: 'detail'; post: Post; context: Ltp1Context }
    /** A Take above a reply in the detail page's thread (`ThreadBody`). */
    | { variant: 'thread'; post: Post; context: Ltp1Context }
    /** A reply under a Take (`TakeReplies`): the Take's live author badge for the reply's author. */
    | { variant: 'reply'; post: Post; context: Ltp1Context }
    /** A plain comment on a Takes surface or the legacy timeline (`PlainCommentCell`). */
    | {
          variant: 'comment';
          post: Post;
          /** The page's badge target: the snapshot pill shows only a snapshot about it. */
          badgeTarget: TakeBadgeTarget | null;
          commentComposeOptions?: CommentComposeOptions;
          /** Replaces the snapshot pill (the legacy timeline's pill + match card). */
          bodyFooter?: ReactNode;
      }
    /** A reply under a plain comment (`TakeReplies`). */
    | { variant: 'comment-reply'; post: Post; badgeTarget: TakeBadgeTarget | null };

export interface TakePresentation {
    /** For `SinglePost` / `ThreadBody`. */
    presentation: PostPresentation;
    /** Rendered between the body and the action bar. */
    bodyFooter: ReactNode;
    /** The `detail` variant only: the page's meta line and action grid. */
    detailMeta?: PostDetailMetaPresentation;
}

/**
 * How a Take, a plain comment and their replies look (FW-8380): the one place that decides it.
 * Every call site passes the result to the generic post components instead of setting flags.
 */
export function getTakePresentation(request: TakePresentationRequest): TakePresentation {
    switch (request.variant) {
        case 'cell': {
            const { post, context, target, commentComposeOptions } = request;
            return {
                presentation: {
                    ...STRIPPED_HEADER,
                    showLikeCount: true,
                    headerBadge: <TakeAuthorBadge post={post} context={context} />,
                    actionsMask: TAKE_ACTIONS_MASK,
                    commentComposeOptions,
                },
                bodyFooter: (
                    <TakeQuotedCardSlot
                        context={context}
                        showTargetCard={!isTakeAboutTarget(context, target)}
                        className="mt-2"
                    />
                ),
            };
        }
        case 'detail': {
            const { post, context } = request;
            return {
                presentation: {
                    ...STRIPPED_HEADER,
                    showHeaderDate: true,
                    indentDetailBody: true,
                    headerBadge: <TakeAuthorBadge post={post} context={context} />,
                },
                bodyFooter: <TakeQuotedCardSlot context={context} className="mt-2" />,
                detailMeta: {
                    condensedStatistics: true,
                    statisticsClassName: 'mb-1.5 px-4',
                    actionsClassName: 'px-4 py-1.5',
                    actionsMask: TAKE_ACTIONS_MASK,
                    commentComposeOptions: TAKE_REPLY_COMPOSE_OPTIONS,
                },
            };
        }
        case 'thread': {
            const { post, context } = request;
            return {
                presentation: {
                    ...STRIPPED_HEADER,
                    headerBadge: <TakeAuthorBadge post={post} context={context} />,
                    actionsMask: TAKE_ACTIONS_MASK,
                    showLikeCount: true,
                    commentComposeOptions: TAKE_REPLY_COMPOSE_OPTIONS,
                },
                bodyFooter: <TakeQuotedCardSlot context={context} indent={false} className="mb-2" />,
            };
        }
        case 'reply': {
            const { post, context } = request;
            return {
                presentation: {
                    ...PLAIN_COMMENT,
                    compact: true,
                    actionsMask: REPLY_ACTIONS_MASK,
                    headerBadge: <TakeAuthorBadge post={post} context={context} />,
                },
                bodyFooter: null,
            };
        }
        case 'comment': {
            const { post, badgeTarget, commentComposeOptions, bodyFooter } = request;
            return {
                presentation: { ...PLAIN_COMMENT, actionsMask: TAKE_ACTIONS_MASK, commentComposeOptions },
                bodyFooter: bodyFooter ?? (
                    <div className="ml-[var(--post-indent,52px)]">
                        <TakeSnapshotBadge post={post} target={badgeTarget} />
                    </div>
                ),
            };
        }
        case 'comment-reply': {
            const { post, badgeTarget } = request;
            return {
                presentation: { ...PLAIN_COMMENT, compact: true, actionsMask: REPLY_ACTIONS_MASK },
                bodyFooter: (
                    <div className="ml-10">
                        <TakeSnapshotBadge post={post} target={badgeTarget} />
                    </div>
                ),
            };
        }
    }
}
