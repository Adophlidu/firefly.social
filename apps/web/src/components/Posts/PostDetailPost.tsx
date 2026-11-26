import { memo } from 'react';

import { LegacyCommentBodyFooter } from '#/components/Posts/LegacyCommentBodyFooter.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';
import { TakeDetailPost } from '#/components/Takes/TakeDetailPost.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { readTakeDetailContext } from '#/helpers/takes/take.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostDetailPostProps {
    post: Post;
}

export const PostDetailPost = memo<PostDetailPostProps>(function PostDetailPost({ post }) {
    const takeContext = readTakeDetailContext(post, FEATURE_FLAGS.takes);
    if (takeContext) return <TakeDetailPost post={post} context={takeContext} />;

    return (
        <SinglePost
            post={post}
            className="border-b-0"
            disableAnimate
            isDetail
            showAskChat
            showTranslate
            bodyFooter={<LegacyCommentBodyFooter post={post} fullWidth />}
        />
    );
});
