'use client';

import { memo } from 'react';

import { SinglePost } from '#/components/Posts/SinglePost.js';
import { getTakePresentation } from '#/components/Takes/takePresentation.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface TakeDetailPostProps {
    post: Post;
    /** The post's parsed context (`readTakeDetailContext`). */
    context: Ltp1Context;
}

/**
 * The main post of a Take's detail page (FW-8380), in its `detail` presentation
 * (`getTakePresentation`): laid out like the timeline cell, without the cell's
 * action bar; the page renders the meta line and the Take actions below it.
 */
export const TakeDetailPost = memo(function TakeDetailPost({ post, context }: TakeDetailPostProps) {
    const { presentation, bodyFooter } = getTakePresentation({ variant: 'detail', post, context });
    return (
        <SinglePost
            post={post}
            className="border-b-0"
            disableAnimate
            isDetail
            showTranslate
            showAskChat
            presentation={presentation}
            bodyFooter={bodyFooter}
        />
    );
});
