import { PostType } from '@dimensiondev/enums';

import type { Post } from '#/providers/types/SocialMedia.js';

/** Timeline identity of a post: a mirror and its original are separate rows. */
export function getPostDedupeKey(post: Post) {
    if (post.mirrors?.length || post.type === PostType.Mirror) return `${post.postId}:mirror`;
    return post.postId;
}
