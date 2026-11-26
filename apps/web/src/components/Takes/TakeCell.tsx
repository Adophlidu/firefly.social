'use client';

import { memo, type ReactNode } from 'react';

import { SinglePost } from '#/components/Posts/SinglePost.js';
import { getTakePresentation } from '#/components/Takes/takePresentation.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { TakeTarget } from '#/helpers/takes/take.js';
import type { CommentComposeOptions } from '#/hooks/useCommentPost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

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
 * LTP-1 context, in its `cell` presentation (`getTakePresentation`).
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
    const { presentation, bodyFooter } = getTakePresentation({
        variant: 'cell',
        post,
        context,
        target,
        commentComposeOptions: replyComposeOptions,
    });
    return (
        <SinglePost
            post={post}
            presentation={presentation}
            listKey={listKey}
            index={index}
            bodyFooter={bodyFooter}
            footer={footer}
        />
    );
});
