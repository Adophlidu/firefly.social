'use client';

import { memo } from 'react';

import { SinglePost } from '#/components/Posts/SinglePost.js';
import { TakeAuthorBadge } from '#/components/Takes/TakeAuthorBadge.js';
import { TakeQuotedCard } from '#/components/Takes/TakeQuotedCard.js';
import type { Ltp1Context } from '#/helpers/ltp1Contexts.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface TakeDetailPostProps {
    post: Post;
    /** The post's parsed context (`readTakeDetailContext`). */
    context: Ltp1Context;
}

/**
 * The main post of a Take's detail page (FW-8380): laid out like the Take
 * timeline cell (header with the author's live badge and relative time, the
 * full text under the name column, the quoted card with its market / asset
 * card), without the cell's action bar; the page
 * renders the meta line and the four Take actions below it.
 */
export const TakeDetailPost = memo(function TakeDetailPost({ post, context }: TakeDetailPostProps) {
    return (
        <SinglePost
            post={post}
            className="border-b-0"
            disableAnimate
            isDetail
            indentDetailBody
            showTranslate
            showAskChat
            hideHeaderHandle
            hideNonFireflySourceIcon
            showHeaderDate
            headerBadge={<TakeAuthorBadge post={post} context={context} />}
            bodyFooter={
                <div className="ml-[52px] mt-2 empty:hidden" data-testid="take-quoted-card">
                    <TakeQuotedCard context={context} />
                </div>
            }
        />
    );
});
