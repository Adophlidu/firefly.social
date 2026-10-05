import { memo } from 'react';

import { OrbPostBodyFooter } from '#/components/Posts/OrbPostBodyFooter.js';
import { SinglePost } from '#/components/Posts/SinglePost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

interface PostDetailPostProps {
    post: Post;
}

export const PostDetailPost = memo<PostDetailPostProps>(function PostDetailPost({ post }) {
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
