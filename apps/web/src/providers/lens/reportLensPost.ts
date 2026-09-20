import { reportPost as reportPostToFirefly } from '#/providers/firefly/endpoint/reportPost.js';
import { reportLensPostDirect } from '#/providers/lens/lensPostActionApi.js';
import type { Post } from '#/providers/types/SocialMedia.js';

export async function reportLensPost(post: Post) {
    await reportLensPostDirect(post.postId);
    return reportPostToFirefly(post);
}
