import { memo } from 'react';

import { OrbPostBodyFooter } from '#/components/Posts/OrbPostBodyFooter.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';
import { TakeDetailPost } from '#/components/Takes/TakeDetailPost.js';
import { FEATURE_FLAGS } from '#/constants/featureFlags.js';
import { readTakeDetailContext } from '#/helpers/ltp1Takes.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostDetailPostProps {
    post: Post;
}

export const PostDetailPost = memo<PostDetailPostProps>(function PostDetailPost({ post }) {
    const takeContext = readTakeDetailContext(post, FEATURE_FLAGS.comments);
    if (takeContext) return <TakeDetailPost post={post} context={takeContext} />;

    return (
        <SinglePost
            post={post}
            className="border-b-0"
            disableAnimate
            isDetail
            showAskChat
            showTranslate
            bodyFooter={<OrbPostBodyFooter post={post} fullWidth />}
        />
    );
});
