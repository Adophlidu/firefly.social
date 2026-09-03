import { mirrorBskyPostViaSocialApi } from '#/providers/bsky/bskySocialApi.js';

export async function mirrorBskyPost(postId: string, _authorId?: number): Promise<string> {
    return mirrorBskyPostViaSocialApi(postId);
}
