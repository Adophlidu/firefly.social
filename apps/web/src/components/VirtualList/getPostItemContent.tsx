import { SinglePost, type SinglePostProps } from '#/components/Posts/SinglePost.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export function getPostItemContent(post: Post, postProps?: Partial<SinglePostProps>) {
    return (
        <SinglePost post={post} key={`${post.publicationId}-${post.postId}`} showMore {...postProps} keepMutedSpace />
    );
}
