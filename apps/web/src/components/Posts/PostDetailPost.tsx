import { memo } from 'react';

import { LegacyCommentBodyFooter } from '#/components/Posts/LegacyCommentBodyFooter.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';
import { getTakePresentation } from '#/components/Takes/takePresentation.js';
import type { Ltp1Context } from '#/helpers/ltp1/contexts.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostDetailPostProps {
    post: Post;
    /** The post's Take context, parsed once by the page (`readTakeDetailContext`). */
    takeContext: Ltp1Context | null;
}

/**
 * The main post of the post detail page. A Take (FW-8380) takes its `detail`
 * presentation (`getTakePresentation`): laid out like the timeline cell, without
 * the cell's action bar; the page renders the meta line and the Take actions below it.
 */
export const PostDetailPost = memo<PostDetailPostProps>(function PostDetailPost({ post, takeContext }) {
    const take = takeContext ? getTakePresentation({ variant: 'detail', post, context: takeContext }) : null;

    return (
        <SinglePost
            post={post}
            className="border-b-0"
            disableAnimate
            isDetail
            showAskChat
            showTranslate
            presentation={take?.presentation}
            bodyFooter={take ? take.bodyFooter : <LegacyCommentBodyFooter post={post} fullWidth />}
        />
    );
});
