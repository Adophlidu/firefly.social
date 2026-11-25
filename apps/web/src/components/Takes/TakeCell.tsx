'use client';

import { memo, type ReactNode } from 'react';

import type { PostActionsMask } from '#/components/Actions/PostActions.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';
import { TakeAuthorBadge } from '#/components/Takes/TakeAuthorBadge.js';
import { TakeQuotedCard } from '#/components/Takes/TakeQuotedCard.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import { isTakeAboutTarget, type TakeTarget } from '#/helpers/ltp1Takes.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

/** A Take shows exactly Comment, Like (with count), Tips and Share. */
const TAKE_ACTIONS_MASK: PostActionsMask = {
    mirror: true,
    collect: true,
    bookmark: true,
    statistics: true,
};

export interface TakeCellProps {
    post: Post;
    /** The post's parsed context (`readTakeContext`). */
    context: Ltp1Context;
    /** The detail page's own target: Takes about it drop their market / asset card. */
    target?: TakeTarget;
    listKey?: string;
    index?: number;
    /** Reply-compose payload for the Comment action. */
    replyComposeOptions?: CommentComposeOptions;
    /** Rendered below the action bar (the replies toggle). */
    footer?: ReactNode;
}

/**
 * The Take timeline cell (FW-8380): a Lens post from the Firefly app with an
 * LTP-1 context. Header with the author's live position badge after the name, the Lens more
 * menu, the post text, the context's quoted card and the four Take actions.
 */
export const TakeCell = memo(function TakeCell({
    post,
    context,
    target,
    listKey,
    index,
    replyComposeOptions,
    footer,
}: TakeCellProps) {
    return (
        <SinglePost
            post={post}
            hideHeaderHandle
            hideNonFireflySourceIcon
            showLikeCount
            headerBadge={<TakeAuthorBadge post={post} context={context} />}
            actionsMask={TAKE_ACTIONS_MASK}
            commentComposeOptions={replyComposeOptions}
            listKey={listKey}
            index={index}
            bodyFooter={
                <div className="ml-[52px] mt-2 empty:hidden" data-testid="take-quoted-card">
                    <TakeQuotedCard context={context} showTargetCard={!isTakeAboutTarget(context, target)} />
                </div>
            }
            footer={footer}
        />
    );
});
