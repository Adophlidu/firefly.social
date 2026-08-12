import type { Post } from '#/providers/types/SocialMedia.js';

let pendingPost: Post | undefined;

export function setPostNavigationSnapshot(post: Post) {
    pendingPost = post;
}

export function getPostNavigationSnapshot() {
    return pendingPost;
}

export function clearPostNavigationSnapshot(post: Pick<Post, 'source' | 'postId'>) {
    if (pendingPost?.source === post.source && pendingPost.postId === post.postId) {
        pendingPost = undefined;
    }
}
